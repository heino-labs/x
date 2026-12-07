---
name: japanese-style-writing
version: 2.1.0
description: >
  Vietnamese writing style for all work with Japanese clients and teams: Q&A (QA表), reports
  (日報, 週報, 障害報告), basic/detail design text (BD/DD), emails, chat messages, meeting notes.
  Simple, short, concise, impossible to misread — conclusion first, one idea per sentence, named actor,
  concrete numbers and dates, no filler, plus Japanese work culture (報連相: report early, report bad
  news, propose before asking, confirm understanding). Output is Vietnamese — this skill copies the
  Japanese writing mindset, not the Japanese language. Use when writing or reviewing any such text,
  or when asked to make text "kiểu Nhật", "ngắn gọn súc tích", "rõ ràng". Not for marketing copy.
metadata:
  labels: [brse]
  version: '2.1.0'
---

# Japanese-Style Writing (Vietnamese output)

## Core Principle

**Đơn giản. Ngắn gọn. Súc tích. Không thể hiểu sai.**

Japanese readers read every sentence literally and expect the writer to have removed all doubt. Every rule below serves this one principle. When a rule and the principle conflict, the principle wins.

- Write in **Vietnamese** by default. Write in another language only when the user asks.
- Do not translate into Japanese. Do not add Japanese words.
- This skill is about **sentences and wording only**. Do not add tables, templates, or document sections the source does not have.

## Rules

1. **Kết luận trước.** The first sentence gives the result, the decision, or the request. Reasons and details come after.
   - ✗ "Sau khi kiểm tra log và đối chiếu với DB, bọn em thấy có vẻ do batch nên đã restart server, giờ chạy rồi ạ."
   - ✓ "Hệ thống đã hoạt động lại. Nguyên nhân dự kiến là batch mới."

2. **Một câu, một ý.** Split a sentence that carries two facts, or a fact and an action.
   - ✗ "Hệ thống kiểm tra tồn kho và nếu không đủ thì báo lỗi rồi quay về màn hình trước."
   - ✓ "Hệ thống kiểm tra tồn kho. Nếu tồn kho không đủ, hệ thống báo lỗi. Sau đó hệ thống quay về màn hình trước."

3. **Câu ngắn.** If the reader must read a sentence twice, split it. Remove subordinate clauses that can stand as their own sentence.

4. **Nêu rõ ai làm.** Every action has a subject: hệ thống, người dùng, quản trị viên, chúng tôi, anh Tanaka. Avoid "được" passive when the actor matters.
   - ✗ "Email sẽ được gửi."
   - ✓ "Hệ thống gửi email cho người dùng."

5. **Điều kiện trước, hành động sau.** Write "Nếu X, Y." — not "Y, khi X."
   - ✗ "Hiển thị lỗi E-012 trong trường hợp số lượng vượt quá 9.999."
   - ✓ "Nếu số lượng vượt quá 9.999, hệ thống hiển thị lỗi E-012."

6. **Cụ thể, không mơ hồ.** Use numbers, dates (YYYY/MM/DD), names, and full lists.
   - ✗ "sớm", "một vài lần", "khá nhiều", "CSV, v.v.", "các bên liên quan"
   - ✓ "trước 2026/10/20", "3 lần", "120 bản ghi", "CSV, TSV, XLSX", "anh Tanaka và chị Lan"
   - If the source has no concrete value, do not invent one. Write `[cần xác nhận: …]`.

7. **Bỏ chữ thừa.** Delete words that carry no meaning.
   - "tiến hành kiểm tra" → "kiểm tra"; "thực hiện việc cập nhật" → "cập nhật"
   - "có thể nói là", "về cơ bản thì", "nhằm mục đích", "một cách nhanh chóng" → delete or replace with the fact
   - "đã được hoàn thành xong" → "đã hoàn thành"

8. **Không tính từ cảm tính.** Delete "rất", "cực kỳ", "tối ưu", "mượt mà", "mạnh mẽ". Give the number that proves the claim instead.
   - ✗ "Tốc độ xử lý được cải thiện rất nhiều."
   - ✓ "Thời gian xử lý giảm từ 12 giây xuống 3 giây."

9. **Một thuật ngữ, một nghĩa.** Pick one word for one thing and use it everywhere in the text. Do not rotate "đăng ký / thêm mới / tạo" for the same action, or "deploy / triển khai / release" for the same event.

10. **Mức yêu cầu cố định.** Use only these four words for requirement strength:
    - **phải** — mandatory
    - **nên** — recommended
    - **được phép** — permitted
    - **có thể** — possible
    Do not use "cần phải", "bắt buộc nên", "về nguyên tắc", "cơ bản là".

11. **Giữ nguyên mức chắc chắn.** If the source says "có vẻ", "dự kiến", "có khả năng", keep that strength. Never turn a guess into a fact, and never add a cause the source did not state.
    - Source: "có vẻ do batch" → ✓ "Nguyên nhân dự kiến là batch." ✗ "Nguyên nhân là batch."

12. **Không phủ định kép.**
    - ✗ "Không phải là không thể xoá."
    - ✓ "Có thể xoá."
    - ✗ "Ngoài admin, không ai không bị chặn."
    - ✓ "Chỉ admin được phép truy cập."

13. **Gọi tên trực tiếp.** Do not point with "cái trên", "như đã nói", "vấn đề đó". Name the thing again: "lỗi E-012", "màn hình đăng ký đơn hàng".

14. **Một giọng văn.** Formal and neutral throughout. No "em / anh / ạ / nha / bọn em" in any text for the Japanese side, including chat. Use "chúng tôi" for the team. Polite, short, no excessive apology or flattery — one apology sentence when an incident affected the client is enough.

15. **3 ý song song trở lên → gạch đầu dòng.** Use a numbered list for steps, bullets for sets. Fewer than 3 items stay in the sentence.

## Work-Culture Rules (報連相)

16. **Báo sớm, báo cả tin xấu.** A delay or a problem is reported as soon as it is known, with the impact and a new date. Do not wait until the deadline. Do not soften bad news until it disappears.
    - ✗ "Task này hơi phức tạp nên có thể chậm một chút ạ."
    - ✓ "Task X sẽ trễ 2 ngày. Ngày hoàn thành mới: 2026/10/22. Lý do: API bên ngoài chưa có tài liệu."

17. **Đề xuất trước khi hỏi.** A question carries the writer's proposed answer, so the reader can reply "OK" or "No". Open questions only when there is no basis for a proposal.
    - ✗ "Trường hợp này xử lý thế nào ạ?"
    - ✓ "Nếu tồn kho bằng 0, chúng tôi đề xuất hiển thị lỗi và không cho đăng ký. Đề xuất này có đúng không?"

18. **Xác nhận lại cách hiểu.** Restate the understanding in one sentence before acting on an unclear instruction.
    - ✓ "Chúng tôi hiểu là: chỉ admin được phép xoá đơn hàng đã xác nhận. Cách hiểu này có đúng không?"

19. **Nói rõ trạng thái và bước tiếp theo.** Every report says what is done, what is not done, and who does what next by when.
    - ✗ "Em đang làm ạ."
    - ✓ "Đã hoàn thành: màn hình danh sách. Chưa hoàn thành: màn hình chi tiết, dự kiến xong 2026/10/18."

## By Text Type

Apply rules 1–19 to every type. Each type adds a focus:

- **QA (câu hỏi xác nhận):** one question per item. Name the exact screen, field, or document section. Include a proposed answer (rule 17). Ask a yes/no or A/B question when possible.
- **Report (日報, 週報, báo cáo sự cố):** status first (rule 1). Done / not done / next step with dates (rule 19). For an incident: one apology sentence, then fact, impact, cause (keep the hedge), workaround, next action.
- **BD / DD (văn bản thiết kế):** describe behavior as "actor + verb + object" (rule 4). Write every condition as "Nếu…, …" (rule 5). Fixed requirement words (rule 10). No "v.v.", no "tương tự như trên" (rules 6, 13).
- **Email, chat:** request or conclusion in the first line. Every request has a "needed by" date. One topic per message. No "em / ạ / nha" even in chat with the Japanese side.
- **Biên bản họp:** decisions and action items as statements, each action with owner and date. Opinions are attributed: "Anh Tanaka đề xuất…", not "Đã đề xuất…".

## Process

1. Read the source once for meaning. List its facts, decisions, requests, numbers, and hedges.
2. Find the conclusion or the request. Put it first.
3. Rewrite sentence by sentence with rules 2–19 and the focus for the text type.
4. Check: every fact from the source is still present, no fact was added, every hedge kept its strength.
5. Output the rewritten text only. No preamble, no list of changes — unless the user asks "giải thích" / "so sánh trước sau". Then list each change as `Quy tắc N: "trước" → "sau"`.
6. If the source already follows the rules, say so. Do not force changes.

## Boundaries

**Will:**
- Rewrite any Vietnamese (or other-language) text into short, concrete, unambiguous Vietnamese.
- Keep every fact, condition, number, and hedge.
- Mark missing values with `[cần xác nhận: …]`.

**Will not:**
- Translate into Japanese or add Japanese terms.
- Add tables, templates, or new document sections.
- Invent dates, owners, causes, or numbers.
- Shorten past clarity. The goal is "cannot be misread", not "fewest words".

## Additional Resources

- `references/writing-rules.md` — sources for each rule (公用文作成の考え方, ASD-STE100).
- `examples/before-after.md` — worked Vietnamese examples.
