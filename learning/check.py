#!/usr/bin/env python3
"""교육용 폴더 검사: 용어집 중복, 없는 용어 링크, 목차 누락.

사용: python3 learning/check.py [학습 폴더 경로]
"""
import re
import sys
from pathlib import Path

BASE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
CATEGORIES = ["design", "industry", "tools-data"]
errors = []


def norm(s):
    return re.sub(r"\s+", " ", s.strip()).lower()


def read(path):
    """파일을 읽되 코드블록·인라인 코드(형식 예시)는 검사 대상에서 뺀다."""
    text = re.sub(r"(?s)```.*?```", "", path.read_text(encoding="utf-8"))
    return re.sub(r"`[^`\n]*`", "", text)


# 1) 용어집 파싱: 항목 이름(한글명, 영문명, 전체 제목)과 별칭을 모두 모은다.
names = {}  # 정규화한 이름 -> 항목 제목
glossary = BASE / "glossary.md"
glossary_text = read(glossary)
entries = re.split(r"(?m)^### ", glossary_text)[1:]
for body in entries:
    title, _, rest = body.partition("\n")
    title = title.strip()
    keys = {norm(title)}
    m = re.match(r"(.+?)\s*\((.+)\)\s*$", title)
    if m:
        keys |= {norm(m.group(1)), norm(m.group(2))}
    alias = re.search(r"(?m)^- 별칭:\s*(.+)$", rest)
    if alias:
        keys |= {norm(a) for a in re.split(r"[,，]", alias.group(1)) if a.strip()}
    if not re.search(r"(?m)^- 뜻:\s*\S", rest):
        errors.append(f"용어집 '{title}': '- 뜻:' 줄이 없다")
    for k in keys:
        if k in names and names[k] != title:
            errors.append(f"용어 중복: '{k}' 가 '{names[k]}' 와 '{title}' 에 모두 있다")
        names.setdefault(k, title)

# 2) 노트: [[용어]] 링크 확인, 목차 등록 확인
readme = (BASE / "README.md").read_text(encoding="utf-8")
link_re = re.compile(r"\[\[([^\]]+)\]\]")
notes = [p for c in CATEGORIES for p in sorted((BASE / c).glob("*.md"))]
for note in notes:
    rel = f"{note.parent.name}/{note.name}"
    text = read(note)
    if rel not in readme:
        errors.append(f"목차 누락: {rel} 가 README.md 목차에 없다")
    for link in link_re.findall(text):
        if norm(link) not in names:
            errors.append(f"{rel}: [[{link}]] 가 용어집에 없다")

# 3) 용어집 안의 '관련' 링크 확인
for link in link_re.findall(glossary_text):
    if norm(link) not in names:
        errors.append(f"glossary.md: [[{link}]] 항목이 없다")

if errors:
    print("검사 실패:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"검사 통과: 용어 {len(entries)}개, 노트 {len(notes)}개")
