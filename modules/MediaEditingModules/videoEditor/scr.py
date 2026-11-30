import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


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


def run_ffmpeg(args, step_name):
    command = [find_ffmpeg(), "-hide_banner", "-y", *args]
    print(f"Running: {step_name}")
    result = subprocess.run(
        command,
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


def ensure_assets():
    names = ("top_right.gif", "top_left.gif", "bottom_right.gif", "bottom_left.gif")
    missing = [str(SCRIPT_DIR / name) for name in names if not (SCRIPT_DIR / name).is_file()]
    if missing:
        raise FileNotFoundError("Missing video overlay asset(s): " + ", ".join(missing))


def encode_video_only(input_file, output_file, filters=None):
    args = ["-i", str(input_file)]
    if filters:
        args += ["-vf", filters]
    args += [
        "-map", "0:v:0",
        "-an",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-movflags", "+faststart",
        str(output_file),
    ]
    run_ffmpeg(args, f"Encoding {output_file.name}")


def add_top_overlays(input_file, output_file):
    top_right = SCRIPT_DIR / "top_right.gif"
    top_left = SCRIPT_DIR / "top_left.gif"
    filter_graph = (
        "[0:v][1:v]overlay=W-w+75:-75:format=auto[tmp1];"
        "[tmp1][2:v]overlay=-75:-75:format=auto[v]"
    )
    run_ffmpeg(
        [
            "-i", str(input_file),
            "-i", str(top_right),
            "-i", str(top_left),
            "-filter_complex", filter_graph,
            "-map", "[v]",
            "-an",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            str(output_file),
        ],
        "Adding top overlays",
    )


def add_bottom_overlays(input_file, output_file):
    bottom_right = SCRIPT_DIR / "bottom_right.gif"
    bottom_left = SCRIPT_DIR / "bottom_left.gif"
    filter_graph = (
        "[0:v][1:v]overlay=W-w+75:H-h+75:format=auto[tmp1];"
        "[tmp1][2:v]overlay=-75:H-h+75:format=auto[v]"
    )
    run_ffmpeg(
        [
            "-i", str(input_file),
            "-i", str(bottom_right),
            "-i", str(bottom_left),
            "-filter_complex", filter_graph,
            "-map", "[v]",
            "-an",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            str(output_file),
        ],
        "Adding bottom overlays",
    )


def create_blurred_background(input_file, output_file):
    encode_video_only(input_file, output_file, "boxblur=5:1")


def scale_overlay(input_file, output_file):
    # Force even dimensions for yuv420p/H.264. This avoids the old
    # "width/height not divisible by 2" retry loop.
    encode_video_only(
        input_file,
        output_file,
        "scale=trunc(iw*0.98/2)*2:trunc(ih*0.98/2)*2",
    )


def compose_final_video(background_file, overlay_file, original_file, output_file):
    # Audio is taken from the original file and encoded to AAC for MP4
    # compatibility (WebM inputs commonly contain Opus audio).
    filter_graph = (
        "[1:v]scale=iw*0.8:ih*0.8[ov];"
        "[0:v][ov]overlay=(W-w)/2:(H-h)/2:shortest=1[v]"
    )
    run_ffmpeg(
        [
            "-i", str(background_file),
            "-i", str(overlay_file),
            "-i", str(original_file),
            "-filter_complex", filter_graph,
            "-map", "[v]",
            "-map", "2:a?",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "18",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-shortest",
            "-movflags", "+faststart",
            str(output_file),
        ],
        "Composing final MP4",
    )


def process_video(video_file, output_dir=None):
    video_file = Path(video_file).expanduser().resolve()
    if not video_file.is_file():
        raise FileNotFoundError(f"Video file does not exist: {video_file}")

    output_dir = Path(output_dir).expanduser().resolve() if output_dir else video_file.parent
    output_dir.mkdir(parents=True, exist_ok=True)
    final_output = output_dir / f"edited_{video_file.stem}.mp4"

    if final_output.exists() and final_output.stat().st_size > 0:
        print(f"Output already exists; skipping: {final_output}")
        print(f"OUTPUT_FILE={final_output}")
        return final_output

    ensure_assets()
    print(f"Starting video processing: {video_file}")
    print(f"Final output: {final_output}")

    try:
        with tempfile.TemporaryDirectory(prefix="media_edit_video_", dir=str(output_dir)) as temp_name:
            temp_dir = Path(temp_name)
            top_output = temp_dir / "top_overlays.mp4"
            all_overlays = temp_dir / "all_overlays.mp4"
            background = temp_dir / "blurred_background.mp4"
            scaled_overlay = temp_dir / "scaled_overlay.mp4"

            add_top_overlays(video_file, top_output)
            add_bottom_overlays(top_output, all_overlays)
            create_blurred_background(video_file, background)
            scale_overlay(all_overlays, scaled_overlay)
            compose_final_video(background, scaled_overlay, video_file, final_output)

        if not final_output.is_file() or final_output.stat().st_size == 0:
            raise RuntimeError(f"FFmpeg did not create a valid output: {final_output}")

        print(f"Successfully processed video: {final_output}")
        print(f"OUTPUT_FILE={final_output}")
        return final_output
    except Exception:
        if final_output.exists():
            try:
                final_output.unlink()
            except OSError:
                pass
        raise


def main():
    if len(sys.argv) < 2:
        print(
            "Usage: python scr.py <video_file_path> [output_dir]",
            file=sys.stderr,
        )
        return 2

    video_file = sys.argv[1]
    output_dir = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else None

    try:
        process_video(video_file, output_dir)
        return 0
    except Exception as error:
        print(f"VIDEO_EDIT_ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
