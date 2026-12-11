Ok this is working great, everything as i decided but 2 main optimizations i want to make are:

# Ok now everything is working well just some more optimizations i need which are as follows -

1.  first is that when program navigate to instagram profile page to scrape post after complete navigation and scraping metadata of profile it should check all posts really need to scrape again or it is unnecessary for that check the json profile data file how many post were scraped last time and compare that with current scaped meta data that if all posts are already scraped than don't go further and press next next button to check each and every post. this time give me only updated scripts. I think this function shold be in ConfigManager
2.  I got this error - "Error: Rate limit reached for model `qwen/qwen3.8-27b` in organization `org_01m8thcvf6e7sv334czhm20y2v` service tier `on_demand` on tokens per day (TPD): Limit 200000, Used 198207, Requested 7294. Please try again in 39m36.432s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing at GroqCaptionGenerator.\_request (D:\Jitu\Ideas and projects\instaAuto-v2\modules\CaptionGenerationModules\GroqCaptionGenerator.js:200:25)"
    i have an idea to handle this error- i have more than 10 accounts for groq api keys i store them in either json file and when ever any account reaches the limit i can switch to another account and continue processing without waiting for a day. I want to implement this in my script. but it is must that when ever any api reached it's limit it must not used on that same day before 24 hours of limit reaching for that when ever any api key reaches its limit it should be marked as "not usable" for 24 hours and only after that it can be used again. I want to implement this in my script.

3.  i also attached my current script please analyze that and i like some optimizations in that these ones -  
    Groq prompt caching,
    Original caption-> Preserve,
    Reference posts-> Replace with compact style summary,
    Profile metadata-> Remove unnecessary fields,
    One More thing to add in captions generations is emoji when needed and hastags "#" to make it more engaging and relevant for social media platforms.
    Note - Don't sacrifice caption quality by removing useful context.

Ok you gave me files but before applying them in current code base i want some more capation genration optimizations which are as -

1. As currently the result of capation generation is some what similar to given below -
   ```json
         "captionGeneration": {
       "postCategory": "entertainment",
       "visualSummary": "A young woman in a blue satin top is speaking directly to the camera with a playful and confident expression, making a humorous statement.",
       "mood": "playful",
       "captionSuggestions": [
         {
           "style": "Direct & Witty",
           "caption": "Just saying what everyone is thinking 😭 #fyp #reels #foryou",
           "reason": "Directly references the joke in the video while keeping the caption short and relatable, which fits the 'girlies' vibe seen in the comments."
         },
         {
           "style": "Casual & Engaging",
           "caption": "Who would even do this? Not me 😂🙂‍↔️ #viral #trending #reels",
           "reason": "Matches the original caption's energy and the playful emoji used, encouraging people to react to the humor."
         },
         {
           "style": "Minimalist",
           "caption": "😅 #fyp #foryou #reels #trend",
           "reason": "Sometimes less is more; a single expressive emoji lets the video's audio and visual humor speak for itself without needing a long sentence."
         }
       ],
       "recommendedCaption": "Just saying what everyone is thinking 😭 #fyp #reels #foryou",
       "model": "qwen/qwen3.8-27b",
       "usage": {
         "queue_time": 0.143292131,
         "prompt_tokens": 3827,
         "prompt_time": 0.281147559,
         "completion_tokens": 320,
         "completion_time": 0.631360835,
         "total_tokens": 4147,
         "total_time": 0.912508394
       },
       "requestId": "req_01m903n7k0e518ymmz7zc5m7e2",
       "rateLimits": {
         "remainingRequests": "995",
         "resetRequests": "7m12s",
         "remainingTokens": "1343",
         "resetTokens": "54.771s",
         "retryAfter": null
       }
     },
   ```
   in the above capition generation there are many things which are actually not necessary all the time hence i want them to be optional so when they are not necessary they could be disable and so less token will be used i think when they disabled. properties which i want to be optional are - "postCategory", "visualSummary" and "reason"
   One more thing is that many captions are only in english instead i want 2 options which are - allEnglishCaptions or allHinglishCaptions or randomEnglishOrHinglish

current state is zipped and attacted i didn't have done a lot changes so please analyze and now i want one more thing to implement that is when a post downloaded, edited and caption generated than create a zip file of it's orginal media, edited media & post's json data and delete (configurable deleteAfterZipping: true) orginal media, edited media & post's json if deleteAfterZipping is false than don't delete, also after zipping the files must update the profileData's post array respective post property postFilesZipped: true. so the same files won't again zipped also the name of zip should be username-postCode and there are so many documentation files which are not updated and making confusions so you can use them as reference to create new files but they are not reliable so please create some documentations like how to use, all cofiguration document, and some documents for developers for future debugging and new feature implemetation, and tell me which files / documentation files i should remove. Note please be carefull this project's current working is satisfactorily good so do not break any functionality and please do not give any code for migration from old to new just give me files which should update in a zip file i will replace them and start the project again do not give me unnecessary extra files
