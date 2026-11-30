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
