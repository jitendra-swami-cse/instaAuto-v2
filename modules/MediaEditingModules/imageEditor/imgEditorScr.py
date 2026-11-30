import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image


SCRIPT_DIR = Path(__file__).resolve().parent


def find_ffmpeg():
    configured = os.environ.get("FFMPEG_PATH")
    executable = configured or shutil.which("ffmpeg")
    if not executable:
        raise RuntimeError(
            "FFmpeg was not found. Restart PowerShell after installation, "
            "or set FFMPEG_PATH to the full path of ffmpeg.exe."
        )
    return executable


def run_ffmpeg(command, step_name):
    ffmpeg = find_ffmpeg()
    full_command = [ffmpeg, "-hide_banner", "-y", *command]
    result = subprocess.run(
        full_command,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"{step_name} failed with FFmpeg exit code {result.returncode}:\n{result.stderr}"
        )
    return result


def get_image_dimensions(image_path):
    with Image.open(image_path) as image:
        return image.size


def make_blurred_background(input_file, output_file):
    run_ffmpeg(
        [
            "-i", str(input_file),
            "-vf", "boxblur=2:2",
            "-frames:v", "1",
            str(output_file),
        ],
        "Creating blurred background",
    )


def resize_image(input_file, output_file, scale_factor=0.96):
    run_ffmpeg(
        [
            "-i", str(input_file),
            "-vf", f"scale=trunc(iw*{scale_factor}/2)*2:trunc(ih*{scale_factor}/2)*2:flags=lanczos",
            "-frames:v", "1",
            str(output_file),
        ],
        "Resizing input image",
    )


def resize_masks(width, height, high_opacity, temp_dir):
    overlay_name = "highOpacityOverlayMask.png" if high_opacity else "lowOpacityOverlayMask.png"
    vignette_name = "highOpacityVignetteMask.png" if high_opacity else "lowOpacityVignetteMask.png"

    overlay_source = SCRIPT_DIR / overlay_name
    vignette_source = SCRIPT_DIR / vignette_name

    for mask in (overlay_source, vignette_source):
        if not mask.is_file():
            raise FileNotFoundError(f"Required mask asset is missing: {mask}")

    resized_overlay = temp_dir / "resized_overlay.png"
    resized_vignette = temp_dir / "resized_vignette.png"

    scale_filter = f"scale={width}:{height}:flags=lanczos"
    run_ffmpeg(["-i", str(overlay_source), "-vf", scale_filter, "-frames:v", "1", str(resized_overlay)],
               "Resizing overlay mask")
    run_ffmpeg(["-i", str(vignette_source), "-vf", scale_filter, "-frames:v", "1", str(resized_vignette)],
               "Resizing vignette mask")
    return resized_overlay, resized_vignette


def apply_masks(input_file, overlay_mask, vignette_mask, output_file):
    run_ffmpeg(
        [
            "-i", str(input_file),
            "-i", str(overlay_mask),
            "-i", str(vignette_mask),
            "-filter_complex", "[0:v][1:v]overlay=0:0[tmp];[tmp][2:v]overlay=0:0",
            "-frames:v", "1",
            str(output_file),
        ],
        "Applying image masks",
    )


def create_final_image(background_file, foreground_file, output_file, mirror_image):
    foreground_filter = "[1:v]hflip[fg];" if mirror_image else ""
    foreground_label = "[fg]" if mirror_image else "[1:v]"
    filter_complex = (
        f"{foreground_filter}[0:v]{foreground_label}"
        "overlay=(W-w)/2:(H-h)/2:shortest=1"
    )

    extension = output_file.suffix.lower()
    if extension == ".webp":
        codec_options = ["-c:v", "libwebp", "-quality", "90", "-compression_level", "6"]
    else:
        codec_options = ["-c:v", "mjpeg", "-q:v", "2"]

    run_ffmpeg(
        [
            "-i", str(background_file),
            "-i", str(foreground_file),
            "-filter_complex", filter_complex,
            "-frames:v", "1",
            *codec_options,
            str(output_file),
        ],
        "Creating final edited image",
    )


def process_image(image_path, mirror_image=True, high_opacity_overlay=False, output_dir=None):
    image_path = Path(image_path).expanduser().resolve()
    if not image_path.is_file():
        raise FileNotFoundError(f"Image file does not exist: {image_path}")

    output_dir = Path(output_dir).expanduser().resolve() if output_dir else image_path.parent
    output_dir.mkdir(parents=True, exist_ok=True)

    source_extension = image_path.suffix.lower()
    if source_extension not in {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff", ".gif", ".avif"}:
        raise ValueError(f"Unsupported image extension: {source_extension}")

    output_extension = ".webp" if source_extension == ".webp" else ".jpg"
    opacity_label = "high_opac" if high_opacity_overlay else "low_opac"
    output_file = output_dir / f"edited_{opacity_label}_{image_path.stem}{output_extension}"

    if output_file.exists() and output_file.stat().st_size > 0:
        print(f"Output already exists; skipping: {output_file}")
        print(f"OUTPUT_FILE={output_file}")
        return output_file

    print(f"Starting image processing: {image_path}")
    print(f"Final output: {output_file}")

    temp_files = []
    try:
        with tempfile.TemporaryDirectory(prefix="media_edit_img_") as temp_name:
            temp_dir = Path(temp_name)
            background = temp_dir / "blurred_background.jpg"
            resized = temp_dir / "resized_foreground.png"
            masked = temp_dir / "masked_foreground.png"

            make_blurred_background(image_path, background)
            resize_image(image_path, resized)

            width, height = get_image_dimensions(resized)
            overlay_mask, vignette_mask = resize_masks(
                width, height, high_opacity_overlay, temp_dir
            )
            apply_masks(resized, overlay_mask, vignette_mask, masked)
            create_final_image(background, masked, output_file, mirror_image)

        if not output_file.is_file() or output_file.stat().st_size == 0:
            raise RuntimeError(f"FFmpeg did not create a valid output file: {output_file}")

        # Retain the existing process counter/log behavior.
        counter_file = SCRIPT_DIR / "counter.txt"
        log_file = SCRIPT_DIR / "process_log.txt"
        try:
            counter = int(counter_file.read_text(encoding="utf-8").strip() or "0") + 1
        except (FileNotFoundError, ValueError):
            counter = 1
        counter_file.write_text(str(counter), encoding="utf-8")
        with log_file.open("a", encoding="utf-8") as log:
            log.write(f"{counter}.  {image_path}\n")

        print(f"Successfully processed image: {output_file}")
        print(f"OUTPUT_FILE={output_file}")
        return output_file
    except Exception:
        if output_file.exists():
            try:
                output_file.unlink()
            except OSError:
                pass
        raise


def main():
    if len(sys.argv) < 2:
        print(
            "Usage: python imgEditorScr.py <image_path> "
            "[mirrorImage=true|false] [highOpacityOverlay=true|false] [output_dir]",
            file=sys.stderr,
        )
        return 2

    image_path = sys.argv[1]
    mirror_image = sys.argv[2].lower() == "true" if len(sys.argv) > 2 else True
    high_opacity = sys.argv[3].lower() == "true" if len(sys.argv) > 3 else False
    output_dir = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] else None

    try:
        process_image(image_path, mirror_image, high_opacity, output_dir)
        return 0
    except Exception as error:
        print(f"IMAGE_EDIT_ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
