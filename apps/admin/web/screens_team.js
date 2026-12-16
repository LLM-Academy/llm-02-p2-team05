// 팀 메뉴: 팀원(초대 링크·있는 계정으로 더하기·역할·빼기), 열쇠 상태.
"use strict";

const STATUS_TEXT = { invited: "초대됨", active: "사용 중", removed: "뺌" };

function modal(title, ...kids) {
  const back = el("div", { class: "modal-back", role: "dialog", "aria-modal": "true", "aria-label": title });
  const close = () => back.remove();
  back.addEventListener("click", (e) => { if (e.target === back) close(); });
  back.append(el("div", { class: "modal" }, el("h2", {}, title), ...kids, el("div", { class: "row" }, el("button", { class: "ghost", onclick: close }, "닫기"))));
  document.body.append(back);
  return close;
}

SCREENS["team/members"] = async () => {
  const d = await api("/api/team");
  const roleSel = (value, onPick) => el("select", { onchange: (e) => onPick(e.target.value) }, Object.entries(ROLE_LABEL).map(([k, t]) => el("option", { value: k, selected: k === value }, t)));
  async function change(m, values, text) {
    if (!confirm(`${m.email}: ${text}. ${ME.shown} 이름으로 남습니다.`)) return;
    try { await api(`/api/team/${m.user_id}`, values); say("바꿨습니다.", true); go("team", "members"); } catch (e) { say(e.message); go("team", "members"); }
  }
  const actionsOf = (m) => {
    if (!d.can_manage) return null;
    if (m.status === "removed") return el("button", { class: "ghost", onclick: () => change(m, { status: "active" }, "다시 더합니다") }, "다시 더하기");
    return el("div", { class: "row" }, m.status === "active" ? roleSel(m.role, (v) => change(m, { role: v }, `역할을 ${ROLE_LABEL[v]}로 바꿉니다`)) : null,
      el("button", { class: "danger", onclick: () => change(m, { status: "removed" }, "팀원에서 뺍니다 (계정과 기록은 남음)") }, "빼기"));
  };
  const invite = () => {
    const email = el("input", { type: "email", size: 30, placeholder: "팀원 이메일", required: true });
    const role = roleSel("reviewer", () => {});
    const out = el("div", {});
    const close = modal("팀원 더하기", el("p", { class: "hint" }, "초대 링크를 만들어 이 창에만 한 번 보여 줍니다. 메일은 보내지 않으니, 복사해서 팀원에게 직접 전달하세요."),
      el("div", { class: "row" }, email, role, el("button", { onclick: async () => {
        try {
          const r = await api("/api/team/invite", { email: email.value, role: role.value });
          const box = el("input", { readonly: true, value: r.link, size: 50, "aria-label": "초대 링크" });
          out.replaceChildren(el("p", {}, box, el("button", { onclick: () => { navigator.clipboard?.writeText(r.link); box.select(); } }, "복사")),
            el("p", { class: "msg" }, `이 창을 닫으면 다시 볼 수 없습니다. ${r.hours}시간 뒤 만료됩니다.`));
          say("초대 링크를 만들었습니다.", true);
        } catch (e) { say(e.message); }
      } }, "초대 링크 만들기")), out);
    return close;
  };
  const addExisting = () => {
    const email = el("input", { type: "email", size: 30, placeholder: "있는 계정의 이메일" });
    const role = roleSel("reviewer", () => {});
    modal("있는 계정으로 더하기", el("p", { class: "hint" }, "브랜드 웹 등에 이미 가입한 계정을 이메일로 찾아 팀원으로 더합니다."),
      el("div", { class: "row" }, email, role, el("button", { onclick: async () => {
        try { await api("/api/team/add-existing", { email: email.value, role: role.value }); say("더했습니다.", true); document.querySelector(".modal-back")?.remove(); go("team", "members"); }
        catch (e) { say(e.message); }
      } }, "더하기")));
  };
  const mine = d.rows.find((m) => String(m.user_id).toLowerCase() === String(ME.id).toLowerCase());
  const nameIn = el("input", { size: 20, maxlength: 30, value: mine?.display_name || "", placeholder: "표시 이름" });
  const pw = () => {
    const a = el("input", { type: "password", autocomplete: "new-password" }), b = el("input", { type: "password", autocomplete: "new-password" });
    modal("비밀번호 바꾸기", el("p", { class: "hint" }, "8~20자, 영문·숫자·특수문자."), el("div", { class: "row" }, a, b, el("button", { onclick: async () => {
      if (a.value !== b.value) return say("두 비밀번호가 같지 않습니다.");
      if (!PW_RULE.test(a.value)) return say("8~20자, 영문·숫자·특수문자를 모두 넣어 주세요.");
      const { error } = await sb.auth.updateUser({ password: a.value });
      if (error) return say("비밀번호를 바꾸지 못했습니다.");
      document.querySelector(".modal-back")?.remove(); say("비밀번호를 바꿨습니다.", true);
    } }, "바꾸기")));
  };
  return el("div", {},
    d.can_manage ? el("div", { class: "row" }, el("button", { onclick: invite }, "팀원 더하기"), el("button", { class: "ghost", onclick: addExisting }, "있는 계정으로 더하기")) : null,
    card("팀원", d.can_manage ? null : el("p", { class: "hint" }, "자기 줄만 보입니다."), table([
      { label: "표시 이름", key: "display_name" }, { label: "이메일", key: "email" }, { label: "역할", get: (m) => ROLE_LABEL[m.role] },
      { label: "상태", get: (m) => STATUS_TEXT[m.status] }, { label: "마지막 로그인", get: (m) => time(m.last_seen_at) }, { label: "더한 날", get: (m) => time(m.added_at) },
      { label: "", get: actionsOf }], d.rows)),
    ME.emergency ? el("p", { class: "msg" }, "지금은 비상 열쇠(ADMIN_USER_IDS)로 들어와 있습니다. 팀원 표에 첫 관리자를 넣어 주세요 (admin_v2.sql 안내).") : null,
    mine ? card("내 정보", el("div", { class: "row" }, nameIn, el("button", { onclick: async () => {
      try { await api("/api/team/me", { display_name: nameIn.value }); say("이름을 바꿨습니다.", true); } catch (e) { say(e.message); }
    } }, "이름 바꾸기"), sb ? el("button", { class: "ghost", onclick: pw }, "비밀번호 바꾸기") : null)) : null);
};

SCREENS["team/keys"] = async () => {
  const d = await api("/api/team/keys/status");
  const WHO = { actions: "Actions 결과 보내기", n8n: "n8n (점검 순서)", "review-bot": "Claude 검토 (review-bot)" };
  return card("열쇠", el("p", { class: "hint" }, "값은 보이지 않고 여기서 바꿀 수도 없습니다 (Vercel 관리자 프로젝트의 환경 변수에서 바꿈). 세 열쇠는 서로 다른 값이어야 합니다."),
    table([{ label: "열쇠", key: "name", mono: true }, { label: "쓰는 곳", get: (k) => WHO[k.robot] }, { label: "채워짐", get: (k) => yes(k.set) }, { label: "마지막으로 쓴 때", get: (k) => time(k.last_used) }], d.keys),
    el("p", {}, `비상 열쇠 ADMIN_USER_IDS: ${d.emergency}명 설정됨 (팀원 표가 비었을 때만 통함)`));
};
