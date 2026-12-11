"""착샷 AI: 미리 만든 모델 사진에 안경을 씌우고, 원본 안경과 같은지 비교합니다."""

import base64
from pathlib import Path

from src.agent import llm
from src.agent.files import small_jpeg

ROOT = Path(__file__).resolve().parents[2]
# 배포할 때는 web 폴더가 없어, deploy-server.yml이 models/로 복사해 둡니다.
MODELS = ROOT / "models" if (ROOT / "models").exists() else ROOT.parent / "web" / "assets" / "models"
POSES = {
    "front": "Keep the pose of image 1: facing the camera.",
    "tilt": "Change only the pose: the head is tilted about 10 degrees.",
    "chin": "Change only the pose: the chin rests lightly on one hand, fingers below the cheekbones, never covering the eyes or glasses.",
    "turn": "Change only the pose: the face is turned about 25 degrees to the left, near ear visible.",
}
SCENES = {
    "studio": "plain light warm-gray studio background, soft even light",
    "white": "pure white seamless background, bright even product-photography light",
    "cafe": "softly blurred quiet cafe background, natural window light",
    "street": "softly blurred city street background, natural daylight",
    "dark": "dark charcoal studio background, dramatic soft side light",
}
KEEP = (" The eyeglasses must be an exact copy of the product in the reference photo: same frame outline, rim thickness, color, bridge,"
        " hinges and temples. Clear lenses stay clear. Do not add logos or text. Photorealistic, sharp focus on the eyeglasses.")


def make(glasses: bytes, mode: str, model: str, pose: str, scene: str, seed: int) -> dict:
    glasses = small_jpeg(glasses, 800)  # 올린 사진은 한 번만 풂
    ref = small_jpeg(glasses, 512)
    if mode == "wear":
        face = small_jpeg((MODELS / f"model_{model}.jpg").read_bytes(), 512)
        text = (f"Put the eyeglasses from image 2 onto the person in image 1. Same person: identical face, hair and clothes. {POSES[pose]} "
                f"Background: {SCENES[scene]}. The glasses sit naturally on the nose and ears, both eyes visible. Vertical portrait." + KEEP)
        shot = llm.draw(text, [face, ref], seed)
    else:
        text = f"Professional product photograph of the eyeglasses in image 1, no person. Background: {SCENES[scene]}. Natural contact shadow, centered." + KEEP
        shot = llm.draw(text, [ref], seed, (1024, 768))
    shot = small_jpeg(shot, 1000)
    try:
        seen = llm.ask("wearing_check", {"mode": mode}, {
            "diff": ["원본과 달라진 점 한 줄"], "same_frame": bool, "natural": bool,
        }, parts=[{"text": "원본 안경"}, llm.image_part(glasses, "image/jpeg"), {"text": "AI가 만든 사진"}, llm.image_part(shot, "image/jpeg")])
        check = {"status": "same" if seen["same_frame"] and seen["natural"] else "different", "diff": seen["diff"][:3]}
    except llm.AIError:
        check = {"status": "unknown", "diff": []}  # 비교하지 못하면 통과로 치지 않음
    return {"image": "data:image/jpeg;base64," + base64.b64encode(shot).decode(), "check": check}
