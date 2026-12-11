const fs = require("fs-extra");
const path = require("path");
const Browser = require("../CoreModules/Browser.js");
const ConfigManager = require("../CoreModules/ConfigManager.js");
const Logger = require("../CoreModules/Logger.js");
const Instagram = require("./Instagram.js");
const utils = require("../../utils/utils.js");

class InstaScraper {
  constructor() {
    this.maxFileSize = 100 * 1024 * 1024; // 100MB
    this.supportedMediaTypes = ["image", "video", "carousel"];
  }

  /* ────────────────────────────── Profile ────────────────────────────── */

  scrapeProfileMetadata = async (username) => {
    try {
      if (username) await Instagram.navigateToProfile(username);

      const profileMetaData = await Browser.page.evaluate(() => {
        const username = document.querySelector("h2")?.textContent.trim();
        const contentMeta = document.querySelectorAll('meta[name="description"]')[0]?.content;
        const bio = contentMeta?.split("Instagram:")[1]?.trim();

        const followersCountText = contentMeta.substring(0, contentMeta.indexOf("Followers")).trim();
        const followingCountText = contentMeta.split("Followers,")[1].split("Following")[0].trim();
        const postsCountText = contentMeta.split("Following,")[1].split("Posts")[0].trim();
        const profilePicUrl = document.querySelectorAll(`a[href="/${username}/"] img`)[0]?.src;

        const parseCount = (text) => {
          if (!text) return 0;
          const cleanText = text.replace(/,/g, "");
          if (cleanText.includes("K")) return Math.floor(parseFloat(cleanText) * 1000);
          if (cleanText.includes("M")) return Math.floor(parseFloat(cleanText) * 1000000);
          return parseInt(cleanText) || 0;
        };

        return {
          username: username.replace("@", ""),
          bio,
          profilePicUrl,
          postsCount: parseCount(postsCountText),
          postsCountIsApproximate: /[KM]/i.test(postsCountText),
          followersCount: parseCount(followersCountText),
          followingCount: parseCount(followingCountText),
          isPrivate: !![document.body].find((el) => el.textContent?.toLowerCase().includes("profile is private")),
          isVerified: !!document.querySelector('svg[aria-label="Verified"]'),
          scrapedAt: new Date().toISOString(),
        };
      });

      ConfigManager.currentProfile = { ...ConfigManager.currentProfile, ...profileMetaData };
      ConfigManager.currentProfile.profilePath = await ConfigManager.createProfileStructure(username);

      await fs.writeJson(`${ConfigManager.currentProfile.profilePath}/${username}.json`, ConfigManager.currentProfile, { spaces: 2 });
      return ConfigManager.currentProfile;
    } catch (error) {
      await Logger.logError("Failed to extract profile info:", error);
      return null;
    }
  };

  /* ────────────────────────────── Scrape loop ────────────────────────────── */

  scrapeProfile = async (username, options = {}) => {
    const scrapeStartedAt = Date.now();
    let capture = null;
    let processedPostViews = 0;
    const uniquePostCodes = new Set();
    let successfulMediaDownloads = 0;
    let failedMediaDownloads = 0;

    try {
      ConfigManager.currentProfile ||= await ConfigManager.getProfile(username);
      const hasExplicitMaxPosts = Number.isFinite(Number(options.maxPosts)) && Number(options.maxPosts) > 0;
      let { maxPosts = Number.MAX_SAFE_INTEGER } = options;

      await Logger.info(`PHASE 1/3: SCRAPING — starting profile: ${username}`);
      await Logger.info(`Maximum posts requested: ${Number.isFinite(maxPosts) ? maxPosts : "all available posts"}`);
      await Instagram.navigateToProfile(username);

      const currentProfile = await this.scrapeProfileMetadata(username);
      if (!currentProfile) throw new Error(`Could not read profile metadata for ${username}.`);
      if (currentProfile.isPrivate) {
        await Logger.warn(`Profile ${username} is private. No posts can be scraped.`);
        return { success: false, reason: "private-profile", processedPostViews, successfulMediaDownloads, failedMediaDownloads };
      }
      if (!currentProfile.postsCount) {
        await Logger.info(`Profile ${username} has no posts to download.`);
        return { success: true, reason: "no-posts", processedPostViews, successfulMediaDownloads, failedMediaDownloads };
      }

      maxPosts = Math.min(Number.isFinite(maxPosts) ? maxPosts : currentProfile.postsCount, currentProfile.postsCount);
      await Logger.info(`Profile reports ${currentProfile.postsCount} post(s); scraping up to ${maxPosts}.`);

      // Avoid opening the first post and traversing Instagram's Next button when
      // the saved profile JSON already contains the requested number of distinct
      // post codes. Carousel slides are counted as one Instagram post.
      const scrapeProgress = await ConfigManager.getScrapeProgress(username, maxPosts);
      await Logger.info(`Saved scrape progress: ${scrapeProgress.scrapedPostCount}/${scrapeProgress.targetPostCount} distinct posts.`);

      const canTrustProfilePostCount = !currentProfile.postsCountIsApproximate || hasExplicitMaxPosts;
      if (scrapeProgress.isComplete && canTrustProfilePostCount) {
        await Logger.success(
          `SCRAPING SKIPPED — ${username} already has all ${scrapeProgress.targetPostCount} requested posts in its profile JSON. No post navigation was performed.`,
        );
        return {
          success: true,
          skipped: true,
          reason: "all-requested-posts-already-scraped",
          scrapedPostCount: scrapeProgress.scrapedPostCount,
          targetPostCount: scrapeProgress.targetPostCount,
          processedPostViews,
          successfulMediaDownloads,
          failedMediaDownloads,
        };
      }

      if (!canTrustProfilePostCount) {
        await Logger.warn(
          "Instagram displayed an abbreviated post count (K/M). The saved count cannot prove that every post is scraped, so the scraper will verify posts instead of skipping the scan.",
        );
      } else {
        await Logger.info(`Scraping ${scrapeProgress.remainingPostCount} additional post(s) based on the saved profile JSON.`);
      }

      capture = await this.startImageResponseCapture();
      await Browser.EnhancedPage.clickNotClickable('a[href*="/p/"], a[href*="/reel/"]');
      await Browser.EnhancedPage.waitForElementRobust('div[role="dialog"] article');

      let shouldContinue = true;
      while (shouldContinue && uniquePostCodes.size < maxPosts) {
        const currentPostUrl = await Browser.page.url();
        const currentPostCode = currentPostUrl.match(/\/(?:p|reel)\/([^/?]+)/)?.[1] || currentPostUrl;
        uniquePostCodes.add(currentPostCode);
        processedPostViews += 1;
        await Logger.info(`[SCRAPE post ${uniquePostCodes.size}/${maxPosts} | view ${processedPostViews}] Processing: ${currentPostUrl}`);

        try {
          let postMediaDetailsArr = await this.postMediaDetailsExtraction();
          if (!Array.isArray(postMediaDetailsArr) || postMediaDetailsArr.length === 0) {
            throw new Error("No downloadable media details were extracted from this post.");
          }

          postMediaDetailsArr = await ConfigManager.checkPostStatus(postMediaDetailsArr);
          for (let mediaIndex = 0; mediaIndex < postMediaDetailsArr.length; mediaIndex += 1) {
            const postMediaDetails = postMediaDetailsArr[mediaIndex];
            const mediaLabel = `${postMediaDetails.postType || "unknown"} ${postMediaDetails.postCode || "unknown"}${postMediaDetails.imgIndex ? ` (slide ${postMediaDetails.imgIndex})` : ""}`;

            if (!postMediaDetails.postNeedUpdate) {
              await Logger.info(`[SCRAPE ${processedPostViews}] SKIP — already downloaded: ${mediaLabel}`);
              continue;
            }

            try {
              await Logger.info(`[SCRAPE ${processedPostViews}] DOWNLOAD START — ${mediaLabel}`);
              const postDetails = await this.downloadPostMedia(postMediaDetails, capture);
              if (!postDetails || postDetails === false) {
                throw new Error(`Downloader returned no post details for ${mediaLabel}.`);
              }

              const isUpdated = await ConfigManager.updatePostStatus(postDetails, true);
              if (!isUpdated) throw new Error(`Could not update profile post status for ${mediaLabel}.`);
              await ConfigManager.writeCurrenProfileStatus();
              successfulMediaDownloads += 1;
              await Logger.success(`[SCRAPE ${processedPostViews}] DOWNLOAD SUCCESS — ${mediaLabel}`);
            } catch (downloadError) {
              failedMediaDownloads += 1;
              await Logger.error(
                `[SCRAPE ${processedPostViews}] DOWNLOAD FAILED — URL: ${currentPostUrl} | Media: ${mediaLabel}. Continuing with the next media/post.`,
                downloadError,
              );
            }

            try {
              await Browser.EnhancedPage.waitForPageLoad();
            } catch (waitError) {
              await Logger.warn(`Page-load wait failed after ${currentPostUrl}: ${waitError.message}`);
            }
          }
        } catch (postError) {
          failedMediaDownloads += 1;
          await Logger.error(`[SCRAPE ${processedPostViews}] POST FAILED — URL: ${currentPostUrl}. Will attempt to navigate to the next post.`, postError);
        }

        // Prefer advancing through carousel slides first. Once the carousel ends,
        // advance to the next post in the profile dialog.
        const carouselNextSelector = 'div[role="dialog"] article button[aria-label="Next"]';
        const hasCarouselNext = await Browser.page.evaluate((selector) => !!document.querySelector(selector), carouselNextSelector);
        if (hasCarouselNext) {
          await Logger.info(`Advancing to the next carousel slide for ${currentPostUrl}`);
          await Browser.EnhancedPage.clickNotClickable(carouselNextSelector);
          await Browser.EnhancedPage.waitForPageLoad();
          shouldContinue = true;
        } else {
          const hasNextPost = await Browser.page.evaluate(() => !!document.querySelector('[aria-label="Next"]'));
          if (hasNextPost && uniquePostCodes.size < maxPosts) {
            await Logger.info(`Advancing to the next profile post after ${currentPostUrl}`);
            await Browser.EnhancedPage.clickNotClickable('[aria-label="Next"]');
            await Browser.EnhancedPage.waitForPageLoad();
            shouldContinue = true;
          } else {
            shouldContinue = false;
          }
        }

        if (shouldContinue) await utils.randomDelay(1, 2);
      }

      const elapsedSeconds = ((Date.now() - scrapeStartedAt) / 1000).toFixed(1);
      await Logger.info("PHASE 1/3: SCRAPING — summary");
      await Logger.info(
        `Post views processed: ${processedPostViews} | Media downloads succeeded: ${successfulMediaDownloads} | Media/post failures: ${failedMediaDownloads} | Time: ${elapsedSeconds}s`,
      );
      await Logger.success(`PHASE 1/3: SCRAPING — finished for ${username}`);
      return { success: true, processedPostViews, successfulMediaDownloads, failedMediaDownloads };
    } catch (error) {
      await Logger.error(`PHASE 1/3: SCRAPING — profile-level failure for ${username}.`, error);
      throw error;
    } finally {
      if (capture) capture.stop();
    }
  };

  /* ────────────────────────────── Extraction Post Media Details Must before Downloading ────────────────────────────── */

  postMediaDetailsExtraction = async () => {
    return await Browser.page.evaluate(() => {
      const postCode = document.URL.split("/p/")[1]?.split("/")[0] || document.URL.split("/reel/")[1]?.split("/")[0] || null;

      let isCarouselPost = !!document
        .querySelector('div[aria-modal="true"][role="dialog"] article')
        .querySelector('button[aria-label="Next"], button[aria-label="Go back"]');

      let carouselEls, imgLinks, imgDetails;
      if (isCarouselPost) {
        carouselEls = [
          ...document.querySelectorAll('div[aria-modal="true"][role="dialog"] article [role="presentation"] ul li[style*="transform: translateX("]'),
        ]
          .filter((el) => el.style.width !== "1px")
          .map((el, i) => {
            if (el.querySelector("img")) return { postCode, imgIndex: i + 1, postLink: el.querySelector("img").src, postType: "image" };
            else return { postCode, imgIndex: i + 1, postLink: el.querySelector("video").src, postType: "video" };
          });
        return carouselEls;
      }

      imgLinks = [...document.querySelectorAll('div[role="dialog"] article ._aagv img')]
        .filter((i) => i.naturalWidth > 150 && i.naturalHeight > 150)
        .sort((a, b) => b.naturalWidth * b.naturalHeight - a.naturalWidth * a.naturalHeight)
        .map((el) => el.src);
      imgDetails = imgLinks.map((imgLink) => ({ postType: "image", postLink: imgLink }));
      const videoLinks = [...document.querySelectorAll('div[role="dialog"] article video')].map((vidEl) => vidEl.src);
      const vidsDetails = videoLinks.map((vidlink) => ({ postType: "video", postLink: vidlink }));
      let postMediaDetails = [...imgDetails, ...vidsDetails];

      const imgIndex = document.URL.match(/[?&]img_index=(\d+)/)?.[1] || null;

      postMediaDetails = postMediaDetails.map((obj) => ({ postCode, imgIndex, isCarouselPost, ...obj }));
      return postMediaDetails;
    });
  };

  /* ────────────────────────────── Extraction Post MetaData ────────────────────────────── */
  scrapePostMetaData = async (postMediaDetails) => {
    try {
      let postURL = await Browser.page.url();
      let postDescription = await Browser.page.evaluate(() => document.querySelectorAll("ul h1")[0]?.textContent);
      let numberOfLikes = await Browser.page.evaluate(() => document.querySelector('[href*="/liked_by/"]')?.textContent?.split(" ")[0] * 1);
      let comments = await Browser.page.evaluate(() => {
        /*   let arr = [];
        document.querySelectorAll("ul").forEach((el) => el.textContent.includes("Reply") && arr.push(el));
        let arr1 = arr.map((el) => el.querySelector("h3"));
        let arr2 = arr1.map((el) => el.nextElementSibling);
        let comments = arr2.map((el) => el.textContent);
        let originalComments = [...new Set(comments)];
        originalComments; */
        // -=-=-=-=-=-=-=-=- OR -=-=-=-=-=-=-=-=-
        let arr = [];
        document.querySelectorAll("ul").forEach((el) => el.textContent.includes("Reply") && arr.push(el));
        return [...new Set(arr.map((el) => el.querySelector("h3").nextElementSibling.textContent))];
      });

      if (!postDescription) postDescription = false;
      if (!numberOfLikes) numberOfLikes = 0;
      if (!comments) comments = [];
      const postDetails = { postURL, postDescription, numberOfLikes, comments, ...postMediaDetails };
      const { username, profilePath } = ConfigManager.currentProfile;
      await fs.writeJson(
        path.resolve(
          profilePath,
          postDetails.postType === "video" ? "videos" : postDetails.imgIndex ? "carousels" : "images",
          `${username}-${postDetails.postCode}${postDetails.imgIndex ? `-${postDetails.imgIndex}` : ""}.json`,
        ),
        postDetails,
        { spaces: 2 },
      );

      return postDetails;
    } catch (error) {
      console.error(`Error in function scrapePostMetaData ...... ❌💀❌💀❌💀❌.`);
      console.error(error);
      return false;
    }
  };

  /* ────────────────────────────── Download: carousel ────────────────────────────── */

  downloadCarousel = async (postMediaDetailsArray, capture) => {
    try {
      let currentCarouselPost, newPostMediaDetailsArray;
      let carouselPostsDetailsArr = [];
      let index = 1;
      while (true) {
        currentCarouselPost = postMediaDetailsArray[0];
        currentCarouselPost.imgIndex = index;

        currentCarouselPost = await this.downloadPostMedia(currentCarouselPost, capture);

        carouselPostsDetailsArr.push(currentCarouselPost);

        const hasNext = await Browser.page.evaluate(() => !!document.querySelector('div[role="dialog"] article button[aria-label="Next"]'));
        if (!hasNext) break;

        await Browser.EnhancedPage.clickNotClickable('article button[aria-label="Next"]');
        await Browser.EnhancedPage.waitForPageLoad();

        newPostMediaDetailsArray = await this.postMediaDetailsExtraction();

        // Updating Post media Details array by removing already scraped/downloaded posts
        postMediaDetailsArray = newPostMediaDetailsArray.filter((newPostMediaDetails) => {
          const flagNew = carouselPostsDetailsArr.some((postDone) => newPostMediaDetails.postLink.includes(postDone.postLink));
          return !flagNew;
        });

        index++;
        console.log(`Carousel slide index: ${index}`);
      }

      console.log(`Carousel done: ${index} slides processed`);
      return carouselPostsDetailsArr;
    } catch (error) {
      console.error(`Error in function downloadCarousel ...... ❌💀❌💀❌💀❌.`);
      console.error(error);
      return false;
    }
  };

  /* ────────────────────────────── Download: Video or Image Media of Post not carousel ────────────────────────────── */

  downloadPostMedia = async (postMediaDetails, capture) => {
    let downloadPath;
    try {
      // Image
      if (postMediaDetails.postType === "image") {
        const src = postMediaDetails.postLink;
        if (!src) {
          await Logger.logMSG(`No image src (${postMediaDetails.postCode})`);
          return false;
        }

        await this.forceFreshImageLoad(src, capture);

        const pathname = new URL(src).pathname;
        const hit = capture.responses.get(pathname);
        if (!hit) {
          await Logger.logMSG(`Response missing for ${src}`);
          return false;
        }

        downloadPath = await this.saveCapturedImage(hit.url, hit.buf, postMediaDetails.postCode, postMediaDetails.imgIndex);
        capture.responses.delete(pathname);
      }

      // Video
      else if (postMediaDetails.postType === "video") {
        downloadPath = await this.downloadInstagramPostVideo(postMediaDetails);
      }

      if (!downloadPath)
        throw new Error(`Media download did not produce an output file for ${postMediaDetails.postLink || postMediaDetails.postCode || "unknown media"}.`);

      const postDetails = await this.scrapePostMetaData(postMediaDetails);
      if (!postDetails) throw new Error(`Post metadata extraction failed for ${postMediaDetails.postCode || "unknown post"}.`);
      return postDetails;
    } catch (error) {
      const failedUrl = postMediaDetails?.postURL || postMediaDetails?.postLink || "URL unavailable";
      await Logger.error(`downloadPostMedia failed. URL: ${failedUrl}`, error);
      return false;
    }
  };

  /* ────────────────────────────── Image capture plumbing ────────────────────────────── */

  startImageResponseCapture = async () => {
    const responses = new Map();

    // Key by pathname only — Instagram rotates CDN hostnames (fjai2-4 → fjai2-6),
    // so hostname+pathname is too strict. Pathname is unique per image.
    const keyOf = (url) => {
      try {
        return new URL(url).pathname;
      } catch {
        return null;
      }
    };

    const remove = await Browser.EnhancedPage.addResponseListener(
      (_req, res) => {
        if (res.request().resourceType() !== "image") return false;
        const host = new URL(res.url()).hostname;
        return host.endsWith("cdninstagram.com") || host.endsWith("fbcdn.net");
      },
      async (_req, res) => {
        try {
          const buf = await res.buffer();
          if (!buf?.length) return;
          responses.set(keyOf(res.url()), { buf, url: res.url() });
        } catch {}
      },
    );

    return {
      responses,
      keyOf,
      stop: () => {
        remove();
        responses.clear();
      },
    };
  };

  saveCapturedImage = async (src, buf, postCode, imgIndex) => {
    if (!buf?.length) return false;
    if (buf.length > this.maxFileSize) {
      await Logger.logMSG(`Image too large: ${buf.length}`);
      return false;
    }

    const ext = (new URL(src).pathname.match(/\.(jpe?g|png|webp|heic)$/i) || [, "jpg"])[1].toLowerCase();
    const { profilePath, username } = ConfigManager.currentProfile;

    const imageSavePath = path.resolve(profilePath, imgIndex ? "carousels" : "images", `${username}-${postCode}${imgIndex ? `-${imgIndex}` : ""}.${ext}`);

    if (await fs.pathExists(imageSavePath)) {
      await Logger.logMSG(`Already exists, skipping: ${imageSavePath}`);
      return imageSavePath;
    }

    await fs.mkdir(path.dirname(imageSavePath), { recursive: true });
    await fs.writeFile(imageSavePath, buf);
    await Logger.logMSG(`Image saved: ${imageSavePath} (${(buf.length / 1024).toFixed(1)} KB)`);
    return imageSavePath;
  };

  forceFreshImageLoad = async (src, capture, timeoutMs = 30000) => {
    const key = capture.keyOf(src);
    if (!key) return false;
    if (capture.responses.has(key)) return true;

    await Browser.page.evaluate((pathname) => {
      // Match by pathname to tolerate query-string / currentSrc differences.
      const imgs = [...document.querySelectorAll('div[role="dialog"] article img')];
      const targets = imgs.filter((img) => {
        try {
          return new URL(img.currentSrc || img.src).pathname === pathname;
        } catch {
          return false;
        }
      });
      for (const img of targets) {
        const u = new URL(img.currentSrc || img.src);
        u.searchParams.set("_t", Date.now());
        img.src = u.toString();
      }
    }, key);

    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (capture.responses.has(key)) return true;
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    return false;
  };

  /* ────────────────────────────── Video Recording and Downloading that Recording ────────────────────────────── */

  downloadInstagramPostVideo = async (postMediaDetails) => {
    const page = Browser.page;
    const isVideoPresent = await page.evaluate(() => !!document.querySelector("article video"));
    if (!isVideoPresent) {
      await Logger.logMSG("No video found on page.");
      return false;
    }

    const { profilePath, username } = ConfigManager.currentProfile;
    const { postCode, imgIndex } = postMediaDetails || {};

    if (!postCode) {
      throw new Error("downloadInstagramPostVideo requires postCode to create a consistent video filename.");
    }

    // Match the naming convention used by image files and their JSON sidecars.
    const videoFileName = `${username}-${postCode}${imgIndex ? `-${imgIndex}` : ""}.webm`;
    const videoSavePath = path.resolve(profilePath, "videos", videoFileName);

    if (await fs.pathExists(videoSavePath)) {
      await Logger.logMSG(`Video already exists, skipping recording: ${videoSavePath}`);
      return videoSavePath;
    }

    const dataUrl = await page.evaluate(async (fnSource) => {
      const recordVideo = new Function(`return (${fnSource})`)();
      return await recordVideo();
    }, this.recordVideo.toString());

    if (!dataUrl) {
      await Logger.logMSG("Video recording returned no data.");
      return false;
    }

    const base64 = dataUrl.split(",")[1];
    const buffer = Buffer.from(base64, "base64");

    await fs.mkdir(path.dirname(videoSavePath), { recursive: true });
    await fs.writeFile(videoSavePath, buffer);

    await Logger.logMSG(`Video saved: ${videoSavePath} (${(buffer.length / 1024 / 1024).toFixed(2)} MB)`);
    return videoSavePath;
  };

  recordVideo = async () => {
    const video = document.querySelector("video");
    if (!video) throw new Error("No <video> element found on page");

    const stream = video.captureStream ? video.captureStream() : video.mozCaptureStream();
    const chunks = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus") ? "video/webm;codecs=vp9,opus" : "video/webm",
    });

    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };

    const finished = new Promise((resolve, reject) => {
      recorder.onstop = async () => {
        try {
          const blob = new Blob(chunks, { type: "video/webm" });
          const dataUrl = await new Promise((res, rej) => {
            const reader = new FileReader();
            reader.onloadend = () => res(reader.result);
            reader.onerror = rej;
            reader.readAsDataURL(blob);
          });
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
    });

    const maxDurationMs = 5 * 60 * 1000;
    const timeout = new Promise((resolve) => setTimeout(() => resolve("timeout"), maxDurationMs));

    video.currentTime = 0;
    await video.play();
    recorder.start();

    const ended = new Promise((resolve) => {
      video.addEventListener(
        "ended",
        () => {
          if (recorder.state !== "inactive") recorder.stop();
          resolve("ended");
        },
        { once: true },
      );
    });

    await Promise.race([ended, timeout]);
    if (recorder.state !== "inactive") recorder.stop();

    return await finished;
  };
}

module.exports = new InstaScraper();
