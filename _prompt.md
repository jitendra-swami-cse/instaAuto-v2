Here i gave you the script i am updated and refactored evey thing is working perfectly well so just ignore everything except download carousel functionality, actually i can't even understand why this is happening, as i used vs code debugger i found on which line it actually is happening that is on line " await new Promise((resolve) => setTimeout(resolve, 800));" of function "forceFreshImageLoad" why just after this line the carousel post changed to next post like the next button click instead it seems

```javascript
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
        const username = document.querySelector("h2").textContent.trim();
        const contentMeta = document.querySelectorAll('meta[name="description"]')[0]?.content;
        const bio = contentMeta?.split("Instagram:")[1]?.trim();

        const followersCountText = contentMeta.substring(0, contentMeta.indexOf("Followers")).trim();
        const followingCountText = contentMeta.split("Followers,")[1].split("Following")[0].trim();
        const postsCountText = contentMeta.split("Following,")[1].split("Posts")[0].trim();
        const profilePicUrl = document.querySelectorAll(`a[href="/${username}/"] img`)[0].src;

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
          followersCount: parseCount(followersCountText),
          followingCount: parseCount(followingCountText),
          isPrivate: !![document.body].find((el) => el.textContent?.toLowerCase().includes("profile is private")),
          isVerified: !!document.querySelector('svg[aria-label="Verified"]'),
          scrapedAt: new Date().toISOString(),
        };
      });

      ConfigManager.currentProfile = profileMetaData;
      ConfigManager.currentProfile.profilePath = await ConfigManager.createProfileStructure(username);

      await fs.writeJson(`${ConfigManager.currentProfile.profilePath}/${username}.json`, ConfigManager.currentProfile, { spaces: 2 });
      return ConfigManager.currentProfile;
    } catch (error) {
      await Logger.logError("Failed to extract profile info:", error);
      return null;
    }
  };

  /* ────────────────────────────── Scrape loop ────────────────────────────── */

  scrapePosts = async (username, options = {}) => {
    try {
      let { maxPosts = 50 } = options;

      await Logger.logMSG(`Scraping posts from: ${username}`);
      await Instagram.navigateToProfile(username);

      const currentProfile = await this.scrapeProfileMetadata(username);
      if (currentProfile?.isPrivate) {
        await Logger.logMSG(`Profile ${username} is private`);
        return false;
      }
      if (currentProfile.postsCount === 0) {
        await Logger.logMSG(`Profile ${username} has no posts to download.`);
        return false;
      }

      if (currentProfile.postsCount < maxPosts) maxPosts = currentProfile.postsCount;

      const capture = await this.startImageResponseCapture();
      try {
        await Browser.EnhancedPage.clickNotClickable('a[href*="/p/"], a[href*="/reel/"]');
        await Browser.EnhancedPage.waitForElementRobust('div[role="dialog"] article');

        let postDownloaded = 0;
        while (postDownloaded < maxPosts) {
          let postMediaDetails = await this.postMediaDetailsExtraction();

          if (!postMediaDetails.isCarouselPost) await this.downloadPostMedia(postMediaDetails, capture);
          else await this.downloadCarousel(capture);

          await Browser.EnhancedPage.clickNotClickable('[aria-label="Next"]');
          postDownloaded++;
          console.log(`Posts downloaded are : ${postDownloaded}`);
          await utils.randomDelay(1, 2);
        }
      } finally {
        capture.stop();
      }
    } catch (error) {
      await Logger.logMSG(`Failed to scrape posts from ${username}: ${error.message}`);
      throw error;
    }
    console.log("All Posts scraping Done.");
  };
  // -=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=

  /* ────────────────────────────── Download: carousel ────────────────────────────── */

  downloadCarousel = async (capture) => {
    let isCarouselNextBtnExists = true;
    let postMediaDetails,
      postDownloadedIndex = 0;
    while (isCarouselNextBtnExists) {
      postMediaDetails = await this.postMediaDetailsExtraction();

      await this.downloadPostMedia(postMediaDetails, capture);

      isCarouselNextBtnExists = await Browser.page.evaluate(() => !!document.querySelector('article button[aria-label="Next"]'));

      if (isCarouselNextBtnExists) await Browser.EnhancedPage.clickNotClickable('article button[aria-label="Next"]');

      await Browser.EnhancedPage.waitForPageLoad();

      postDownloadedIndex++;
      console.log(`postDownloadedIndex is - ${postDownloadedIndex}`);
    }
  };

  // -=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=-=
  /* ────────────────────────────── Extraction ────────────────────────────── */

  postMediaDetailsExtraction = async () => {
    return await Browser.page.evaluate(() => {
      let slideLis, visibleIndex;
      const url = document.URL;
      const postCode = url.split("/p/")[1].split("/")[0];
      const imgIndex = url.match(/[?&]img_index=(\d+)/)?.[1] || null;

      const postMediaDetails = { postCode, imgIndex, isCarouselPost: false };

      const article = document.querySelector('div[role="dialog"] article');

      const isCarouselPost = !!article.querySelector('button[aria-label="Next"], button[aria-label="Go back"]');
      if (isCarouselPost) {
        postMediaDetails.isCarouselPost = true;
        // -=-=-=-=-=-=- Getting Current Slide -=-=-=-=-=-=-
        const track = article.querySelector("ul"); // the carousel ul
        const viewport = track.closest('[role="presentation"]') || track.parentElement;
        const vpRect = viewport.getBoundingClientRect();

        slideLis = [...track.querySelectorAll(":scope > li")].filter((li) => !li.style.width || li.style.width !== "1px"); // skip spacer

        visibleIndex = -1;
        let bestOverlap = 0;
        slideLis.forEach((li, i) => {
          const r = li.getBoundingClientRect();
          const overlap = Math.max(0, Math.min(r.right, vpRect.right) - Math.max(r.left, vpRect.left));
          if (overlap > bestOverlap) {
            bestOverlap = overlap;
            visibleIndex = i;
          }
        });
        // -=-=-=-=-=-=- is little bit complex but it is what it is -=-=-=-=-=-=-
      }

      let videoPost, imagePost;
      if (postMediaDetails.isCarouselPost) videoPost = slideLis[visibleIndex]?.querySelector("video");
      else videoPost = article.querySelector("video");
      if (videoPost)
        return {
          postType: "video",
          postLink: videoPost.currentSrc || videoPost.src,
          ...postMediaDetails,
        };

      if (postMediaDetails.isCarouselPost)
        imagePostContainingElements = slideLis[visibleIndex]?.querySelectorAll('img[src*="cdninstagram"], img[src*="fbcdn"]');
      else imagePostContainingElements = article.querySelectorAll('img[src*="cdninstagram"], img[src*="fbcdn"]');

      imagePost = [...imagePostContainingElements]
        .filter((i) => i.naturalWidth > 150 && i.naturalHeight > 150)
        .sort((a, b) => b.naturalWidth * b.naturalHeight - a.naturalWidth * a.naturalHeight)[0];

      return {
        postType: "image",
        postLink: imagePost.currentSrc || imagePost.src,
        ...postMediaDetails,
      };
    });
  };

  /* ────────────────────────────── Download: one item ────────────────────────────── */

  downloadPostMedia = async (postMediaDetails, capture) => {
    // For image Downloading
    if (postMediaDetails.postType === "image") {
      let src = postMediaDetails.postLink;
      await this.forceFreshImageLoad(src, capture);
      const key = capture.keyOf(src);
      const hit = capture.responses.get(key);
      const saved = await this.saveCapturedImage(hit.url, hit.buf, postMediaDetails.postCode, postMediaDetails.imgIndex);
      capture.responses.delete(key);
      return saved;
    }

    // For Video Downloading
    if (postMediaDetails.postType === "video") await this.downloadInstagramPostVideo();

    return false;
  };

  /* ────────────────────────────── Image capture plumbing ────────────────────────────── */

  startImageResponseCapture = async () => {
    const responses = new Map();
    const keyOf = (url) => {
      try {
        const u = new URL(url);
        return `${u.hostname}${u.pathname}`;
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
    let imageSavePath;
    if (imgIndex) imageSavePath = path.resolve(profilePath, "carousels", `${username}-${postCode}-${imgIndex}.${ext}`);
    else imageSavePath = path.resolve(profilePath, "images", `${username}-${postCode}.${ext}`);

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

    const targetPathname = new URL(src).pathname;

    await Browser.page.evaluate((pathname) => {
      // Match by pathname so we tolerate query-string / currentSrc differences.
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
    }, targetPathname);

    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      if (capture.responses.has(key)) return true;
      // Fallback: any entry whose key ends with the pathname is acceptable.
      for (const k of capture.responses.keys()) {
        if (k.endsWith(targetPathname)) return true;
      }
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
    return false;
  };

  /* ────────────────────────────── Video ────────────────────────────── */

  downloadInstagramPostVideo = async () => {
    const page = Browser.page;
    const isVideoPresent = await page.evaluate(() => !!document.querySelector("article video"));
    if (!isVideoPresent) {
      await Logger.logMSG("No video found on page.");
      return false;
    }

    const { profilePath, username } = ConfigManager.currentProfile;
    const videoSavePath = path.resolve(profilePath, "videos", `${username}-${Date.now()}.webm`);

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
```

```json
[
  {
    "imgIndex": 1,
    "postCode": "CgvgvLPL8G5",
    "isCarouselPost": true,
    "postType": "image",
    "postLink": "https://instagram.fjdh1-6.fna.fbcdn.net/v/t51.82787-15/655219030_18222955906311754_5130165627267846649_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTE5NDc5NQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzIwLnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=Dpz9AA99TdUQ7kNvwF8WSFS&_nc_oc=AdoACCA2g8AA1QcJkk1JdQKBdZXqVac27pkOhUtbw4HpNscKRySkkLrXwbrwHtHOV0yIXdly7ULDZwCynRRjlznC&_nc_zt=23&_nc_ht=instagram.fjdh1-6.fna&_nc_gid=Y-ng_mlsumLOymDkUx_xhg&_nc_ss=7b6a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQQfXSqUl5dYmlnIiN1uZvQf4-iWqexo4I5gqedb3Fj8pg&oe=6B039404",
    "savePath": "E:\\Projects\\instaAuto-v2\\data\\Jitendra_goswami132\\carousels\\jitendra_goswami132-CgvgvLPL8G5-1.jpg"
  },
  {
    "imgIndex": 2,
    "postCode": "CgvgvLPL8G5",
    "isCarouselPost": true,
    "postType": "image",
    "postLink": "https://instagram.fjdh1-5.fna.fbcdn.net/v/t51.82787-15/657874689_18574948642063555_9219777910347432375_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTAyMjU2Nw%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNjM5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=cf8DzpQ-PJEQ7kNvwFRsri_&_nc_oc=AdrKKcXsFAfnuuvgZzZ-mQ3t5ypQi8xJzTfGs07geyhrGLTy8v9wNgHkJsiKIsx4btDWZmOoq33c1YJ5AEl2YjLh&_nc_zt=23&_nc_ht=instagram.fjdh1-5.fna&_nc_gid=Y-ng_mlsumLOymDkUx_xhg&_nc_ss=7b6a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQTw3x_qw7-XGX8PY17LnQxkVOmbmKGJixWfS4mJ5bXUeQ&oe=6B0398F5",
    "savePath": "E:\\Projects\\instaAuto-v2\\data\\Jitendra_goswami132\\carousels\\jitendra_goswami132-CgvgvLPL8G5-2.jpg"
  }
]
```

```json
[
  {
    "postCode": "CgvgvLPL8G5",
    "isCarouselPost": true,
    "postType": "image",
    "postLink": "https://instagram.fjdh1-6.fna.fbcdn.net/v/t51.82787-15/655219030_18222955906311754_5130165627267846649_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTE5NDc5NQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzIwLnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=Dpz9AA99TdUQ7kNvwF8WSFS&_nc_oc=AdoACCA2g8AA1QcJkk1JdQKBdZXqVac27pkOhUtbw4HpNscKRySkkLrXwbrwHtHOV0yIXdly7ULDZwCynRRjlznC&_nc_zt=23&_nc_ht=instagram.fjdh1-6.fna&_nc_gid=Y-ng_mlsumLOymDkUx_xhg&_nc_ss=7b6a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQQfXSqUl5dYmlnIiN1uZvQf4-iWqexo4I5gqedb3Fj8pg&oe=6B039404"
  },
  {
    "postCode": "CgvgvLPL8G5",
    "isCarouselPost": true,
    "postType": "image",
    "postLink": "https://instagram.fjdh1-2.fna.fbcdn.net/v/t51.82787-15/654126276_18089319326237145_5769222575258129846_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTIwNjU3OQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzE5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=W0g32CAkLrUQ7kNvwFqxy3p&_nc_oc=Adp3gX-1EHV-ygoFK3BPTp63aJQrEahBPKEZsObMN1iEPvynx43zoMbQ9bnxVlROZbYoWJCKyHZIDynkrIW1BqzF&_nc_zt=23&_nc_ht=instagram.fjdh1-2.fna&_nc_gid=Y-ng_mlsumLOymDkUx_xhg&_nc_ss=7b6a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQTDjm7O7Opfk3Hi08w8_WP_F6KiVwohnVxq02X9MQYRwA&oe=6B03759D"
  },
  {
    "postCode": "CgvgvLPL8G5",
    "isCarouselPost": true,
    "postType": "image",
    "postLink": "https://instagram.fjdh1-5.fna.fbcdn.net/v/t51.82787-15/657874689_18574948642063555_9219777910347432375_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTAyMjU2Nw%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNjM5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=cf8DzpQ-PJEQ7kNvwFRsri_&_nc_oc=AdrKKcXsFAfnuuvgZzZ-mQ3t5ypQi8xJzTfGs07geyhrGLTy8v9wNgHkJsiKIsx4btDWZmOoq33c1YJ5AEl2YjLh&_nc_zt=23&_nc_ht=instagram.fjdh1-5.fna&_nc_gid=Y-ng_mlsumLOymDkUx_xhg&_nc_ss=7b6a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQTw3x_qw7-XGX8PY17LnQxkVOmbmKGJixWfS4mJ5bXUeQ&oe=6B0398F5"
  }
]
```

<!-- -=-==-================================ -->

at this point postDetails object is as below

```json
{
  "postDescription": undefined,
  "numberOfLikes": 56,
  "comments": [],
  "postCode": "CwB-tVwREKJ",
  "isCarouselPost": false,
  "mediaSavedPath": "D:\\Jitu\\Ideas and projects\\instaAuto-v2\\data\\Jitendra_goswami132\\images\\jitendra_goswami132-CwB-tVwREKJ.webp",
  "postLink": "D:\\Jitu\\Ideas and projects\\instaAuto-v2\\data\\Jitendra_goswami132\\images\\jitendra_goswami132-CwB-tVwREKJ.webp",
  "postType": "image"
}
```

use this postDetails object to determine the path to save this (postDetails) as json file (if File already exists than overwrite that)
if postDetails.postType === "video" then the path for json file will be as -> path.resolve(profilePath, "videos", `${username}-${postCode}.json`);
else path will be as -> imgIndex ? path.resolve(profilePath, "carousels", `${username}-${postCode}-${imgIndex}.json`): imgIndex ? path.resolve(profilePath, "images", `${username}-${postCode}-.json`)

NOTE write shortest possible code

other required details you can find out yourseleve by analyzing this script

<!-- -=-=-=-=-=-= -->

```json

```

```json
[
  {
    "postType": "image",
    "postLink": "https://instagram.famd1-1.fna.fbcdn.net/v/t51.82787-15/655219030_18222955906311754_5130165627267846649_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTE5NDc5NQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzIwLnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=LobxQERRwjEQ7kNvwFJehs1&_nc_oc=Adpd1TpI_45DEAgyKpD5-STtBmk5whUcYIxt9LU968weo01NZdP6_3KkbCr6_wOwYZo&_nc_zt=23&_nc_ht=instagram.famd1-1.fna&_nc_gid=ouO5iHXBrd9m5fBGlGkvUA&_nc_ss=7b7a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQWUfr1VL9Hyy6390B8zSDs1bwTuIhqcJjvJ-8uDEYDO9g&oe=6B0F3944"
  },
  {
    "postType": "image",
    "postLink": "https://instagram.famd1-1.fna.fbcdn.net/v/t51.82787-15/654126276_18089319326237145_5769222575258129846_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTIwNjU3OQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzE5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=OtveaPNI16EQ7kNvwE-hpXc&_nc_oc=AdrpaC2jay2YDyKuu-64CQJjIM-ROJDNw4ARuZaSXT534eXSqvBXUHEdYQ53WW7L7aM&_nc_zt=23&_nc_ht=instagram.famd1-1.fna&_nc_gid=ouO5iHXBrd9m5fBGlGkvUA&_nc_ss=7b7a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQV3rCwKVrJSFKb2oF3M2nrio3QgRG1n9C3VkfJ2NBmLYw&oe=6B0F1ADD"
  },
  {
    "postType": "image",
    "postLink": "https://instagram.famd15-2.fna.fbcdn.net/v/t51.82787-15/657874689_18574948642063555_9219777910347432375_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTAyMjU2Nw%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNjM5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=vpWIVk0VP2MQ7kNvwG0wXxA&_nc_oc=Adqzcj0b0MMPqlf-hAbjFI3ZlDdcXmRF-2URtDsZE42gedNd16yzmh9O535k1WGAbfI&_nc_zt=23&_nc_ht=instagram.famd15-2.fna&_nc_gid=ouO5iHXBrd9m5fBGlGkvUA&_nc_ss=7b7a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQWfkQfIwT8123hCllCeNI7HZIx-6Yv544cIZwUwRrmpwA&oe=6B0F3E35"
  }
]
```

Step 1 - Select all the desired li elements

- document.querySelectorAll('div[aria-modal="true"][role="dialog"] article [role="presentation"] ul li[style*="transform: translateX("]')
  Step 2 - filter out empty li element

<!-- "https://instagram.famd15-2.fna.fbcdn.net/v/t51.82787-15/657874689_18574948642063555_9219777910347432375_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=104&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTAyMjU2Nw%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNjM5LnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=vpWIVk0VP2MQ7kNvwG0wXxA&_nc_oc=Adqzcj0b0MMPqlf-hAbjFI3ZlDdcXmRF-2URtDsZE42gedNd16yzmh9O535k1WGAbfI&_nc_zt=23&_nc_ht=instagram.famd15-2.fna&_nc_gid=h6KIvnxTVoPsFzwJnRJPZg&_nc_ss=7b7a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQXJBH7ftPSUmQhPRT4U5cfsvD8-xHnDIukKyVr7UrtYKA&oe=6B108FB5" -->

<!-- "https://instagram.famd15-2.fna.fbcdn.net/v/t51.82787-15/655219030_18222955906311754_5130165627267846649_n.jpg?stp=dst-jpg_e35_tt6&_nc_cat=108&_nc_map=urlgen_bucketless&ig_cache_key=Mjg5NTY3NzA2MTcwNTE5NDc5NQ%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkNBUk9VU0VMX0lURU0ueHBpZHMuNzIwLnNkci5yZWd1bGFyX3Bob3RvLkMzIn0%3D&_nc_ohc=LobxQERRwjEQ7kNvwFJehs1&_nc_oc=Adpd1TpI_45DEAgyKpD5-STtBmk5whUcYIxt9LU968weo01NZdP6_3KkbCr6_wOwYZo&_nc_zt=23&_nc_ht=instagram.famd15-2.fna&_nc_gid=h6KIvnxTVoPsFzwJnRJPZg&_nc_ss=7b7a8&_nc_ct=RQosPBUIFQIlBAAAAA&oh=00_AQXZADeV4ZmKkcKvkCSEfcSNHh1XxBUDy2Q6c3aU0lDsOw&oe=6B108AC4" -->
