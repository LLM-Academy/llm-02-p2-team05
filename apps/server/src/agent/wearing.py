"""착샷 AI: 모델 사진을 보고 구도·상황·옷·손동작이 다른 착용 사진을 만들고, 원본 안경과 같은지 비교합니다."""

import base64
import io
import re
from pathlib import Path

from PIL import Image

from src.agent import llm
from src.agent.files import small_jpeg

ROOT = Path(__file__).resolve().parents[2]
# apps/server/models/가 있으면 그것을, 없으면 apps/web/assets/models/를 씁니다 (Vercel은 저장소 전체로 빌드해 둘 다 가능).
MODELS = ROOT / "models" if (ROOT / "models").exists() else ROOT.parent / "web" / "assets" / "models"
WOMEN, TEENS = "1357", "78"  # 모델 1, 3, 5, 7은 여성, 7과 8은 10대
# 10대는 상황이 바뀌어도 늘 학생다운 옷을 입습니다.
TEEN_CLOTHES = (("a gray school cardigan over a white collared shirt", "dark straight trousers and white sneakers"),
                ("a navy hooded sweatshirt over a white T-shirt", "straight jeans and white sneakers"))
# 직접 적은 글에 10대나 어린이가 나오는지. AI의 판단(teen)만 믿지 않고 한 번 더 봅니다. 대학생과 19세부터는 어른입니다.
TEEN_WORDS = re.compile(
    r"(?<!\d)1\d대|십대|청소년|미성년|여자아이|남자아이|(?<!대)학생|[중고]딩|여고|남고|소녀|소년|초등|어린이|아동|유아|꼬마|키즈|(?<!\d)(?:\d|1[0-8])\s*(?:살|세(?!기|대))|열\s*(?:한|두|세|네|다섯|여섯|일곱|여덟)?\s*살"
    r"|\bteen|(?<!university )(?<!college )\bstudent|high[- ]school|\b(?:school)?(?:girl|boy)s?\b|\bchild|\bkids?\b|(?<!\d)(?:\d|1[0-8])[- ]years?[- ]old", re.I)

# 구도: 그림 크기와 카메라 지시. 프롬프트는 앞에 쓴 말을 더 잘 따라서 맨 앞에 넣습니다.
SHOTS = {
    "zoom": ((1024, 768), "Extreme close-up photograph, 100mm macro lens. The frame is filled by the eyes and the eyeglasses, "
                          "cropped from the eyebrows down to the tip of the nose."),
    "close": ((768, 1024), "Tight fashion close-up portrait photograph, 100mm lens. The face fills the frame from the hairline to just below the chin, "
                           "with the eyeglasses large in the middle of the frame."),
    "face": ((768, 1024), "Head-and-shoulders portrait photograph, 85mm lens. The face fills about half of the frame height."),
    "half": ((768, 1024), "Waist-up photograph, 50mm lens, taken from two meters away. The head is about one quarter of the frame height; "
                          "both shoulders, the torso and the arms are in the frame."),
    "wide": ((1024, 1024), "Square editorial campaign photograph for an eyewear brand, 50mm lens, taken from three meters away. The head is in the upper third of the frame, "
                           "the body below it down to the waist, with calm, uncluttered space on both sides."),
    "full": ((768, 1152), "Full-length fashion photograph, 35mm lens, taken from five meters away. The whole body from the hair to the shoes is in the frame, "
                          "with empty space above the head and below the shoes. The body is seven and a half heads tall, so the head is small."),
}
# 상황: (장소와 빛, 여성 (윗옷, 하의와 신발), 남성 (윗옷, 하의와 신발)). 하의는 전신에만 씁니다. 다른 구도에 쓰면 전신으로 멀어집니다.
SCENES = {
    "studio": ("against a seamless plain light-gray studio backdrop with soft even light", ("a black high-neck knit top", "black tailored trousers and black loafers"), ("a black wool jacket over a black T-shirt", "black trousers and black shoes")),
    "beige": ("against a seamless plain warm-beige studio backdrop with soft warm light", ("a brown wool tailored jacket over a cream knit", "cream wide trousers and brown loafers"), ("a camel jacket over a brown knit polo shirt", "brown trousers and brown loafers")),
    "sky": ("against a seamless plain sky-blue studio backdrop with clean bright light", ("a navy knit cardigan over a white collared shirt", "gray trousers and black loafers"), ("a dark-green wool jacket over a blue denim shirt", "gray trousers and black shoes")),
    "white": ("in front of a pure white seamless background with bright even light", ("a crisp white shirt", "black slacks and black loafers"), ("a plain white T-shirt and a light-gray overshirt", "black trousers and white sneakers")),
    "cafe": ("in a quiet cafe with wooden tables, warm window light from the left, the room softly blurred behind", ("a sage-green cardigan over a white T-shirt", "light jeans and white sneakers"), ("an oatmeal cotton cardigan over a white T-shirt", "dark jeans and white sneakers")),
    "street": ("on a Seoul side street in late-afternoon sunlight, storefronts softly blurred behind", ("a beige trench coat over a white shirt", "straight jeans and white sneakers"), ("a gray wool coat over a black turtleneck", "black trousers and leather shoes")),
    "office": ("in a bright modern office with large windows, softly blurred behind", ("a charcoal blazer over a light-blue shirt", "charcoal trousers and black loafers"), ("a navy blazer over a white shirt", "navy trousers and leather shoes")),
    "dark": ("in a dark charcoal studio with one dramatic soft side light", ("an elegant black satin blouse", "black trousers and black heels"), ("a black suit jacket over a black shirt", "black trousers and black shoes")),
}
# 단색 배경은 안경 브랜드 화보처럼 차분한 표정, 생활 장면과 10대는 자연스러운 웃음.
BACKDROPS = ("studio", "beige", "sky", "white", "dark")
# 손은 크기·손목·팔이 어디서 나오는지까지 적어야 덜 망가집니다. 쓰지 않는 손이 어디 있는지도 적습니다.
HAND = (" Each hand is life-size, as long from wrist to fingertip as the face from chin to mid-forehead, with four slim fingers and one thumb, "
        "even knuckles and short natural nails.")
# {They} {their}는 모델에 맞춰 바꿉니다.
POSES = {
    "front": "{They} faces the camera.",
    "tilt": "{They} tilts the head about 10 degrees.",
    "turn": "{Their} face is turned only slightly, about 20 degrees to the left, with the eyes still looking into the camera, so one temple of the eyeglasses is visible.",
    "temple": "{They} lightly holds both temples of the eyeglasses beside the hinges, one hand on each side, mirroring each other. Each hand pinches with the thumb and index finger "
              "while the other three fingers curl loosely toward the palm. Each wrist is at cheek height, and each forearm comes up from its own side of the frame." + HAND,
    "chin": "{They} sits at a table and rests the chin on one loose fist. {Their} right hand is closed, four fingers curled in and seen from the knuckle side, the thumb tucked at the side. "
            "The single wrist is straight under the fist and the forearm goes down to the elbow on the table. The left arm lies flat on the table." + HAND,
    "cup": "{They} holds one white ceramic mug by its handle at chest height, well below the chin. The fingers of {their} right hand are closed together around the handle. "
           "The right elbow is bent and the forearm comes from the lower left. The left arm rests below the frame." + HAND,
    "pocket": "{They} stands with the weight on one leg, both hands resting inside the trouser pockets so that only the wrists show.",
    "walk": "{They} walks toward the camera in a relaxed mid-step, the left hand in the pocket and the right arm hanging naturally with softly curled fingers.",
}
# 구도마다 어울리는 포즈. 맞지 않으면 정면으로 만듭니다. 화면(ai.js)의 FITS와 같아야 합니다.
FITS = {"zoom": ("front", "turn"), "close": ("front", "tilt", "turn"), "face": ("front", "tilt", "turn", "temple"), "half": ("front", "turn", "temple", "chin", "cup", "pocket"), "wide": ("front", "turn", "chin", "cup", "pocket"), "full": ("front", "pocket", "walk")}
GLASSES = ("{They} wears the eyeglasses from image {n}: the same frame shape, brow line, rim thickness, colors and metal parts. The bridge rests on the nose, "
           "the temples run back over the ears, the lenses are clear and both eyes are visible. Photorealistic, natural skin texture, correct human proportions.")
KEEP = (" The eyeglasses must be an exact copy of the product in the reference photo: same frame outline, rim thickness, color, bridge,"
        " hinges and temples. Clear lenses stay clear. Do not add logos or text. Photorealistic, sharp focus on the eyeglasses.")

# 안경만 찍은 컷. 정면 사진 한 장으로 만들어서, 45도와 측면의 안 보이는 곳은 AI가 짐작합니다.
ANGLES = {
    "front": "Straight front view at eye level, both lenses facing the camera, the whole eyeglasses in the frame.",
    "a45": "Three-quarter view. The eyeglasses stand open on the surface, turned 45 degrees, so the near lens, the near hinge and the full length of the near temple are visible.",
    "side": "Exact side profile view at eye level. The eyeglasses stand open on the surface; one temple runs horizontally across the frame from the hinge to the curved tip, and the front of the frame is seen edge-on.",
    "zoom": "Extreme macro close-up, 100mm macro lens. One lens corner with its rim and hinge fills the frame, showing the material, finish and thickness.",
}
GUESSED = ("a45", "side")
UNSEEN = " The reference shows only the front, so keep the parts it does not show simple: plain temples in the same color, material and thickness as the rim, with no engraving or decoration."


def product_prompt(angle: str, scene: str) -> str:
    return (f"Professional product photograph. {ANGLES[angle]} The eyeglasses in image 1, no person, {SCENES[scene][0]}. Natural contact shadow."
            + KEEP + (UNSEEN if angle in GUESSED else ""))


def wear_prompt(model: str, shot: str, pose: str, scene: str, plan: dict | None = None) -> str:
    """plan: 대표님이 직접 적은 글에서 뽑은 것 (read_note). 적은 것만 바꾸고 나머지는 고른 대로 둡니다."""
    plan = plan or {}
    woman, teen = model in WOMEN, model in TEENS or bool(plan.get("teen"))
    who, they, their = ("Korean woman", "She", "her") if woman else ("Korean man", "He", "his")
    if model in TEENS:
        who = "17-year-old Korean high-school " + ("girl" if woman else "boy")
    place, *clothes = SCENES[scene]
    top, bottom = (TEEN_CLOTHES if teen else clothes)[0 if woman else 1]
    place = plan.get("place") or place
    if pose not in FITS[shot]:
        pose = "front"
    person = plan.get("person")
    if person:
        they, their = "This person", "their"
    mood = "a soft natural smile" if scene not in BACKDROPS or teen else "a calm, composed fashion-editorial expression and relaxed closed lips"
    feet = " Both feet and the ground under them are visible near the bottom of the frame." if shot == "full" else ""
    text = [SHOTS[shot][1] + feet, f"A new photo of {person}, {place}." if person else f"A new photo of the {who} from image 1, {place}. Exactly the same face, age and hairstyle as image 1."]
    if not plan.get("action"):
        text.append(f"The model has {mood}.")
    if plan.get("clothes") and not teen:  # 10대는 적은 옷 대신 늘 학생다운 옷
        text.append(f"{they} is wearing {plan['clothes']}.")
    elif shot not in ("zoom", "close") and (teen or not person):
        text.append(f"{they} is wearing {top}{f', {bottom}' if shot == 'full' else ''}.")
    if plan.get("action"):
        text.append(plan["action"] + HAND)
    elif shot != "zoom" or pose == "turn":
        text.append(POSES[pose].format(They=they, their=their, Their=their.capitalize()))
    if shot == "full" and pose == "front" and not plan.get("action"):
        text.append(f"Both arms hang relaxed straight down at {their} sides.")
    if shot in ("half", "wide") and pose in ("front", "turn") and not plan.get("action"):
        text.append("Both arms hang relaxed, cropped by the bottom edge of the frame.")
    return " ".join([*text, GLASSES.format(They=they, n=1 if person else 2)])


NOTE_KEYS = ("person", "place", "clothes", "action")


def read_note(note: str, model: str) -> dict:
    """직접 적은 글을 그림 AI가 잘 알아듣는 영어로 바꿉니다. 만들면 안 되는 사진이면 멈춥니다."""
    if not note.strip():
        return {}
    got = llm.ask("wearing_plan", {"note": note, "model": "10대 학생" if model in TEENS else "어른"}, {
        "ok": bool, "reason": "만들 수 없으면 그 까닭 한 문장", "teen": bool, **{k: f"{k} (영어)" for k in NOTE_KEYS},
    })
    if not got["ok"]:
        raise llm.AIError(str(got["reason"])[:120] or "이 내용으로는 사진을 만들 수 없습니다. 다르게 적어 주세요.")
    plan = {k: str(got[k]).strip()[:300] for k in NOTE_KEYS}
    return {**plan, "teen": got.get("teen") is True or bool(TEEN_WORDS.search(f"{note} {plan['person']}"))}


def jpeg(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=95)
    return buf.getvalue()


def crop(data: bytes, *box: float) -> bytes:
    """왼쪽·위·오른쪽·아래를 0~1로 받아 자릅니다."""
    im = Image.open(io.BytesIO(data)).convert("RGB")
    w, h = im.size
    return jpeg(im.crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3]))))


def face_photo(model: str, shot: str) -> bytes:
    """모델 사진. 눈가 확대는 얼굴을 잘라 주고, 멀리서 찍는 구도는 얼굴을 작게 넣어야 구도가 따라옵니다."""
    data = (MODELS / f"model_{model}.jpg").read_bytes()
    if shot == "zoom":
        data = crop(data, .17, .2, .83, .54)
    elif shot in ("half", "wide", "full"):
        im = Image.open(io.BytesIO(data)).convert("RGB")
        k = 2 if shot == "full" else 1.4
        wide = Image.new("RGB", (int(im.width * k), int(im.height * k)), im.getpixel((5, 5)))
        wide.paste(im, (int(im.width * (k - 1) / 2), int(im.height * (k - 1) / 4)))
        data = jpeg(wide)
    return small_jpeg(data, 511)  # 그림 AI는 512px보다 작은 사진만 받음


def look(glasses: bytes, shot: bytes, mode: str, angle: str = "front") -> dict:
    """원본과 비교합니다. 비교하지 못하면 통과로 치지 않습니다."""
    try:
        seen = llm.ask("wearing_check", {"mode": mode, "angle": angle}, {
            "hands": "보이는 손 개수", "wrists": "보이는 손목 개수", "hand_ok": bool, "diff": ["원본과 달라진 점 한 줄"], "same_frame": bool, "natural": bool,
        }, parts=[{"text": "원본 안경"}, llm.image_part(glasses, "image/jpeg"), {"text": "AI가 만든 사진"}, llm.image_part(shot, "image/jpeg")])
    except llm.AIError:
        return {"status": "unknown", "diff": []}
    diff = seen["diff"][:3] + ([] if seen["hand_ok"] else ["손 모양이 어색할 수 있습니다."])
    return {"status": "same" if seen["same_frame"] and seen["natural"] and seen["hand_ok"] else "different", "diff": diff}


def make(glasses: bytes, mode: str, model: str, pose: str, scene: str, seed: int, shot: str = "face", note: str = "", angle: str = "front") -> dict:
    glasses = small_jpeg(glasses, 800)  # 올린 사진은 한 번만 풂
    ref = small_jpeg(glasses, 511)
    if mode == "wear":
        plan = read_note(note, model)
        llm.tell("draw")
        photos = [ref] if plan.get("person") else [face_photo(model, shot), ref]  # 사람을 직접 적으면 준비된 모델을 쓰지 않음
        out = llm.draw(wear_prompt(model, shot, pose, scene, plan), photos, seed, SHOTS[shot][0])
        if shot == "zoom":
            out = crop(out, .08, .12, .92, .75)  # 그림 AI가 턱까지 그릴 때가 많아 한 번 더 자름
    else:
        llm.tell("draw")
        out = llm.draw(product_prompt(angle, scene), [ref], seed, (1024, 768))
    out = small_jpeg(out, 1152)
    image = "data:image/jpeg;base64," + base64.b64encode(out).decode()
    llm.tell("image", image=image)  # 원본과 비교하기 전에 먼저 보여 줍니다
    return {"image": image, "check": look(glasses, out, mode, angle if mode == "product" else "front"),
            "guess": mode == "product" and angle in GUESSED}
