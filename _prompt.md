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
