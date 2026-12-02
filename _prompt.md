Analyze this code base everything is working except MediaEditing, to test media editing i have created file MediaEditingTestScript.js and run debugger.
while debugging i analyzed that before line 48 of MediaEditingTestScript.js everything is working coreetly but i got error there after i think there are some python modules required for editing so check all the files in folder carefully and give me solution and also tell me where the edited files will be stored and how i can modify that path and also analyse and tell me how to test video editing. the error i got is as below-
PS D:\Jitu\Ideas and projects\instaAuto-v2> node .\MediaEditingTestScript.js
Log File already exists.
Starting.....
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-1.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-1.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-1.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-2.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-2.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-2.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-3.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-3.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CgvgvLPL8G5-3.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-1.webp
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-1.webp
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-1.webp: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-2.webp
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-2.webp
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\carousels\jitendra_goswami132-CVVAEbAhGHp-2.webp: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CboYWdMrYit.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CboYWdMrYit.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CboYWdMrYit.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CVkrbKTvQwv.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CVkrbKTvQwv.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CVkrbKTvQwv.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CwB-tVwREKJ.webp
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CwB-tVwREKJ.webp
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CwB-tVwREKJ.webp: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CWDXm0fvnlV.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CWDXm0fvnlV.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CWDXm0fvnlV.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Starting image editing for: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CXlj_u4F2QH.jpg
Using Python script: D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py
Image Editor [stderr]: Traceback (most recent call last):

Image Editor [stderr]: File "D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\imageEditor\imgEditorScr.py", line 3, in <module>
from PIL import Image
ModuleNotFoundError: No module named 'PIL'

Image editing process exited with code 1 for file: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CXlj_u4F2QH.jpg
Image editing failed with exit code 1. Check logs for details.
Failed to edit D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CXlj_u4F2QH.jpg: Error: Image editing failed with exit code 1. Check logs for details.
at ChildProcess.<anonymous> (D:\Jitu\Ideas and projects\instaAuto-v2\modules\MediaEditingModules\MediaEditor.js:88:25)
at ChildProcess.emit (node:events:518:28)
at maybeClose (node:internal/child_process:1101:16)
at ChildProcess.\_handle.onexit (node:internal/child_process:304:5)
Ended........
PS D:\Jitu\Ideas and projects\instaAuto-v2>

# prompt

Could you suggest me how i can get new description suggestions from AI, i provide the given below data of instagram posts i also have media files related to these posts, i want an ai which already have the data of instagram or other social media plateform so that ai can suggest me new description for my post, the description should be based on other post of same category and one more thing description should not look like ai generated it could be in hinglish or it could have some emojis in it or it must not follow gramer rules strictly, like other people create thier own decription for their posts. I think it will be best if that ai first check the post using postURL given in object and then if new description suggestions from AI for Instagram posts should be a combination of natural language tprocessing (NLP) models and social media data analysis.
Note don't give me code or system design for this, just tell me if there is any already existing free AI or free api or or free tool which can do this for me, if no then do a deep research.

```json
    {
      "postURL": "https://www.instagram.com/p/CboYWdMrYit/",
      "numberOfLikes": 65,
      "comments": [],
      "postType": "image",

    },
    {
      "postURL": "https://www.instagram.com/p/CXlj_u4F2QH/",
      "postDescription": "😜😜 No description 😜😜😜😜 Just aviy.... 😜😜",
      "numberOfLikes": 77,
      "comments": [
        "😂😍",
        "Ohhh  kya bat h Bhai"
      ],
      "postType": "image",
    },
    {
      "postURL": "https://www.instagram.com/p/CWDXm0fvnlV/",
      "postDescription": "😎😎😎",
      "numberOfLikes": 77,
      "comments": [
        "Thank uhh alll",
        "Nyc",
        "Super looking bro",
        "😍😍",
        "🔥🔥",
        "❤️❤️",
        "Oooo hooo",
        "❤️❤️❤️❤️",
        "🔥🔥🔥🔥🔥"
      ],
      "postType": "image",
    },
    {
      "postURL": "https://www.instagram.com/p/CV9guxmlx8l/",
      "postDescription": "😍😍😍",
      "numberOfLikes": 70,
      "comments": [],
      "postType": "video",
    },
    {
      "postURL": "https://www.instagram.com/p/CV9de-6Fudj/",
      "postDescription": "😍😍😍No caption needed Just Happy Moments.#jitendranath #cutebaby #feelinghappy #smile😊 #melababu😂😂😂",
      "numberOfLikes": 70,
      "comments": [],
      "postType": "image",
    },
    {
      "postURL": "https://www.instagram.com/p/CVkrbKTvQwv/",
      "postDescription": "So many future dreams.....",
      "numberOfLikes": 70,
      "comments": [
        "Nice",
        "🔥🔥",
        "😍😍"
      ],
      "postType": "image",
    }
```

#

OK i did as you told and that is working well and correct as i asked you,
now some things i want you to do
Most importantly first analyze the files/modules created by me and follow the same coding style as my code files are and refactor / recreate MediaEditingBackgroundWorker.js and geminiCAptionGenerator.js so that will be understandable and easy to read and maintain, also add comments in the code where ever required, also add some new features in the module as below-

1. I think the module before start editing and after completion of media file editing, checks that edited file exists or not and console logs the result.
   1.1 if yes than ok if no then update/the code of module you gave me to check.
2. After checking the edited file existance, module must update the related json file that mediaEdited: date and time using Utils.getDateTime() function. the related json file path can be obtained from the media file path, for example if media file path is D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CboYWdMrYit.jpg then related json file path will be D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CboYWdMrYit.json, also update the profile data file whose path is D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\Jitendra_goswami132.json
3. After editing use geminiCAptionGenerator.js module to generate new description for the edited media file and update the related json file with new description, also update the profile data file with new description.

in the end give me new updated files.

# Prompt

Okay this is working well and correct as i asked you, now some things i want you to do

1. i have attached the current state of my code base please analyze it and whatever code files you give me please follow my coding pattern and coding style, like i prefer modular code, single resposibility principle, not too short functions, not too long functions, proper error handling and logging, and also proper naming conventions for variables and functions. Also make sure that the code is easy to read and maintain, i know i did less comments in my code but i want you to add comments in the code wherever required, also make sure that the code is easy to read and maintain.
2. remove all the code related to capition generation (like "GeminiCaptionGeneratorTest.js" ) using gemini api, then do the following i don't want any un necessary code in the module, i want it to be simple and easy to read and maintain.
3. currently caption generator test uses edited media files to generate new description but i want it to use original media files to generate new description.
4. i want to add this caption generator module in my code base, about adding this, i think best is to add this as self dependent background worker similar to Media Editing in background (as MediaEditingBackgroundWorker.js first find all files and checks for all files which need editing which not and decide by itself and then do editing.).
5. Also similar to MediaEditingBackgroundWorker.js, this new module should be able to find all media files which are edited and then generate new description for them using geminiCAptionGenerator.js module and update the related json file with new description, also update the profile data file with new description.
6. My "Logger.js" module seems incomplete as i checked logs are not any informative i think it will be better if you upgrade that and this app gives console logs in different colors for different types of logs like info, error, warning, success etc. and also wirte the logs in related files.

the output of test you gave me is as -
PS D:\Jitu\Ideas and projects\instaAuto-v2> npm run test
Debugger attached.

> web-automation@1.0.0 test
> node ./GroqCaptionGeneratorTest.js

Debugger attached.
[GroqTest] Loaded metadata: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.json
[GroqTest] Loaded metadata: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\videos\jitendra_goswami132-CgBN1EXFDkl.json

============================================================
GROQ IMAGE + VIDEO CAPTION GENERATOR TEST
============================================================
Vision model: qwen/qwen3.8-27b
Whisper model: whisper-large-v3-turbo
Image: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg (0.16 MB)
Video: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\videos\jitendra_goswami132-CgBN1EXFDkl.webm (9.11 MB)
Audio transcription: Disabled
[GroqTest] FFmpeg and FFprobe are available.

[TEST 1/2] IMAGE CAPTION GENERATION

============================================================
IMAGE RESULT
============================================================
Model: qwen/qwen3.8-27b
Request ID: req_01m8tj7gzrekrrjgkg83tw249d
Token usage: {
"queue_time": 0.139273325,
"prompt_tokens": 2127,
"prompt_time": 0.155762374,
"completion_tokens": 289,
"completion_time": 0.57200731,
"total_tokens": 2416,
"total_time": 0.727769684
}
Rate-limit headers: {
"remainingRequests": "999",
"resetRequests": "1m26.4s",
"remainingTokens": "4921",
"resetTokens": "23.092s",
"retryAfter": null
}

Category: Family & Friends
Visual summary: A close-up selfie of a young man and a baby lying down together on a patterned sheet. Both are looking directly at the camera with gentle smiles.
Mood: Warm, affectionate, candid, happy

Recommended caption:
Bas aisi hi thodi si tootli moment 😍✨

1. Hinglish
   Caption: Bas aisi hi thodi si tootli moment 😍✨
   Reason: Captures the innocence of the baby and the casual vibe of the photo using popular Hinglish.

2. Short & Casual
   Caption: No filter needed. Just pure happiness. 😊
   Reason: A simple, clean caption that lets the genuine smiles in the photo speak for themselves.

3. Playful/Informal
   Caption: Meri chhoti si duniya aur main 😂💕
   Reason: A classic, relatable expression for parents or guardians showing off their 'little world'.

[TEST 2/2] VIDEO CAPTION GENERATION
[GroqTest] Video duration: 43.08 sec; audio stream: yes.
[GroqTest] Extracted frame 1/2 at 10.77 sec (0.04 MB).
[GroqTest] Extracted frame 2/2 at 32.31 sec (0.04 MB).
[GroqTest] Audio transcription disabled in .env.

============================================================
VIDEO RESULT
============================================================
Model: qwen/qwen3.8-27b
Request ID: req_01m8tj86t6ea998nmv507c3kba
Token usage: {
"queue_time": 0.276807832,
"prompt_tokens": 3035,
"prompt_time": 0.302472077,
"completion_tokens": 334,
"completion_time": 0.60804878,
"total_tokens": 3369,
"total_time": 0.910520857
}
Rate-limit headers: {
"remainingRequests": "998",
"resetRequests": "2m52.8s",
"remainingTokens": "1570",
"resetTokens": "52.637s",
"retryAfter": null
}

Category: Personal / Nostalgia
Visual summary: A child with shoulder-length dark hair looking down in a checkered shirt, and a close-up of the same child in a pink Minnie Mouse pajama top.
Mood: Nostalgic, Soft, Tender

Recommended caption:
Yeh chhoti si yaadein hi toh hain jo sabse zyada dil ko chhu leti hain 🥺🕰️

1. Nostalgic Hinglish
   Caption: Yeh chhoti si yaadein hi toh hain jo sabse zyada dil ko chhu leti hain 🥺🕰️
   Reason: Captures the sentimental feeling of looking back at childhood photos, very common on Instagram.

2. Short & Cute
   Caption: Little moments, big memories. ✨
   Reason: A simple, universal phrase that fits the visual of a young child perfectly without over-explaining.

3. Casual English
   Caption: Can't believe how small you used to be. Time flies way too fast. 🥹
   Reason: Sounds like a parent or sibling talking to the child, creating an emotional connection with the viewer.
   [GroqTest] Temporary extracted frames/audio deleted.

================ TEST SUMMARY ================
Image test: PASSED
Video test: PASSED
Original media changed: No
Original JSON changed: No

I have attached the current state of my code base please analyze it, and i run ./GroqCaptionGeneratorTest.js which gave me error as given below, I think the error given below is due to rate limit per as my code request fastly so i think it will be better if you add some time delay in request to groq and there is a rate limit about api requests per minute on groq ai website check that and keep that in mind don't do anything for rate limit per day i have another idea in mind for that as i have more than 8 accounts on groq and i have thier api key so that can be used when one account's limit is reached but i don't want to do that same thing for rate limit per minute, i think adding time delay is best for that so update code carefully and give me updated code file, the output of test you gave me is as given below -
PS D:\Jitu\Ideas and projects\instaAuto-v2> npm run test:captions -- "data/Jitendra_goswami132/images/jitendra_goswami132-CV9de-6Fudj.jpg" "data/Jitendra_goswami132/videos/jitendra_goswami132-CgBN1EXFDkl.webm"

> web-automation@1.0.0 test:captions
> node ./GroqCaptionGeneratorTest.js data/Jitendra_goswami132/images/jitendra_goswami132-CV9de-6Fudj.jpg data/Jitendra_goswami132/videos/jitendra_goswami132-CgBN1EXFDkl.webm

[02/12/2026, 11:32:47 am] [INFO] Testing original media: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg
[02/12/2026, 11:32:47 am] [INFO] Related metadata: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.json
[02/12/2026, 11:32:47 am] [INFO] Generating caption from original media: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg
[02/12/2026, 11:32:48 am] [SUCCESS] Caption generated successfully. Model: qwen/qwen3.8-27b; request ID: req_01m8tnjccde7sr4vn2jqdh6vc3.

=================================================================
CAPTION RESULT: jitendra_goswami132-CV9de-6Fudj.jpg
=================================================================
Model: qwen/qwen3.8-27b
Request ID: req_01m8tnjccde7sr4vn2jqdh6vc3
Token usage: {
"queue_time": 0.259640884,
"prompt_tokens": 2176,
"prompt_time": 0.197200702,
"completion_tokens": 294,
"completion_time": 0.637061292,
"total_tokens": 2470,
"total_time": 0.834261994
}
Rate limits: {
"remainingRequests": "999",
"resetRequests": "1m26.4s",
"remainingTokens": "4840",
"resetTokens": "23.7s",
"retryAfter": null
}
Category: Family & Friends
Visual summary: A close-up selfie of a young man and a baby girl lying down on a patterned bed sheet. The baby is wearing a dark, formal-looking outfit and is smiling brightly.
Mood: Affectionate, Playful, Warm

Recommended caption:
Mere chhote saathi ke saath thoda time... 😍✨

1. Warm & Simple
   Caption: Just us and some happy moments. ❤️
   Reason: A clean, simple caption that mirrors the original intent without being too generic.

2. Playful Hinglish
   Caption: Mere chhote saathi ke saath thoda time... 😍✨
   Reason: Uses natural Hinglish to describe the bonding moment, keeping it personal.

3. Short & Cute
   Caption: Cutest smiles in the room! 😊👶
   Reason: Focuses on the visual element of the baby's bright smile, which is the most striking part of the photo.
   [02/12/2026, 11:32:48 am] [SUCCESS] Caption test passed: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\images\jitendra_goswami132-CV9de-6Fudj.jpg
   [02/12/2026, 11:32:48 am] [INFO] Testing original media: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\videos\jitendra_goswami132-CgBN1EXFDkl.webm
   [02/12/2026, 11:32:48 am] [INFO] Related metadata: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\videos\jitendra_goswami132-CgBN1EXFDkl.json
   [02/12/2026, 11:32:48 am] [INFO] Generating caption from original media: D:\Jitu\Ideas and projects\instaAuto-v2\data\Jitendra_goswami132\videos\jitendra_goswami132-CgBN1EXFDkl.webm
   [02/12/2026, 11:32:49 am] [ERROR] Caption test failed for "data/Jitendra_goswami132/videos/jitendra_goswami132-CgBN1EXFDkl.webm".
   Error: Rate limit reached for model `qwen/qwen3.8-27b` in organization `org_01m8thcvf6e7sv334czhm20y2v` service tier `on_demand` on input tokens per minute (ITPM): Limit 7000, Used 4003, Requested 4627. Please try again in 13.971428571s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing
   at GroqCaptionGenerator.\_request (D:\Jitu\Ideas and projects\instaAuto-v2\modules\CaptionGenerationModules\GroqCaptionGenerator.js:106:23)
   at process.processTicksAndRejections (node:internal/process/task_queues:105:5)
   at async GroqCaptionGenerator.\_generateVisionResponse (D:\Jitu\Ideas and projects\instaAuto-v2\modules\CaptionGenerationModules\GroqCaptionGenerator.js:357:31)
   at async GroqCaptionGenerator.generateCaptionSuggestions (D:\Jitu\Ideas and projects\instaAuto-v2\modules\CaptionGenerationModules\GroqCaptionGenerator.js:465:24)
   at async testMedia (D:\Jitu\Ideas and projects\instaAuto-v2\GroqCaptionGeneratorTest.js:45:18)
   at async main (D:\Jitu\Ideas and projects\instaAuto-v2\GroqCaptionGeneratorTest.js:94:7)

================ TEST SUMMARY ================
Media tested: 2
Passed: 1
Failed: 1
Original media modified: No
Original JSON modified: No
PS D:\Jitu\Ideas and projects\instaAuto-v2>

Okay i think the test has passed as output given below but it didn't update the related json file with new description and also didn't update the profile data file with new description, so please update the code of module you gave me to do that also.
