# 대본 리더 v1 스펙

이동 중에는 폰으로 대본을 읽으며 의견을 남기고, 회사에서는 PC로 팀 의견을 모아 보고 처리한다.

상태: `확정`은 사용자가 정한 것, `검증필요`는 Claude가 정한 것.

## 범위

| 내용 | 상태 |
|---|---|
| 첫 버전은 뷰어와 팀 의견 공유만 확실하게 한다 | 확정 |
| 대본 작성은 나중 버전, 복선 관리는 그 뒤. 첫 버전에 넣지 않는다 | 확정 |
| 쓰는 사람은 2~5명 | 확정 |
| PC는 exe, 폰은 아이폰과 안드로이드가 섞여 있다 | 확정 |
| 폰은 웹앱(홈 화면에 추가)으로 한다 | 검증필요 |
| 대본은 SVN에 엑셀로 있고 줄마다 고유 ID 열이 있다 | 확정 |
| 서버는 두지 않는다. 의견 파일을 SVN에 커밋해 나눈다 | 확정 |
| 의견에는 처리 상태, 답글, 엑셀 행 위치로 이동이 있다 | 확정 |
| 이름이 같으면 같은 사람으로 본다(폰과 PC를 잇는 기준) | 검증필요 |
| 의견 폴더는 대본 폴더 안의 `_의견` | 검증필요 |

## 사용 흐름

1. **폰:** 대본을 열어 읽고, 대사를 눌러 분류와 메모를 남긴다. 회사에 오면 "의견 보내기"로 의견 파일을 PC로 보낸다.
2. **PC:** 처음 한 번 SVN 대본 폴더와 내 이름을 정한다. 폴더의 대본이 서재에 나온다. 폰에서 온 의견 파일을 가져오면 내 의견에 합쳐지고 `_의견/<이름>.json`에 저장된다. "SVN에 올리기"를 누르면 커밋 창이 열린다.
3. **작가:** "SVN에서 받기" 후 대본을 열면 모두의 의견이 대사 옆에 보인다. 의견마다 반영함·보류·반영 안 함을 정하고 답글을 단다. "엑셀에서 열기"로 그 행을 바로 연다.
4. 작가가 엑셀을 고쳐 커밋하면, 다른 사람의 앱이 바뀐 곳을 보여 주고 의견은 ID로 같은 대사에 붙어 있다.

## 파일 구성과 담당

`src/`를 `build.py`로 합쳐 `index.html`을 만든다. 모든 js는 번호 순서로 이어 붙어 한 블록 안에서 이름을 공유한다(import 없음, 같은 이름을 두 번 선언하면 안 된다).

| 담당 | 파일 |
|---|---|
| 데이터 | `01-store.js` `02-xlsx.js` `03-items.js` `04-share.js`(새) `05-backup.js`(새), `test/unit/` |
| 화면 | `app.html` `style.css` `10-main.js` ~ `14-panels.js` `20-team.js`(새) |
| 앱 포장 | `desktop/`(새), `pwa/`(새) |
| 검수 | `test/e2e/` |

## 데이터 약속 (데이터 담당이 만들고 화면 담당이 쓴다)

- 항목(items)에 `id`가 생긴다: 엑셀 ID 열의 값, 없으면 `''`. 열 설정 `cfg.map.id`(없으면 -1). 예전에 저장된 설정에는 `id`가 없으므로 없는 것으로 처리하고, 제목 줄에서 찾아 채운다.
- 내 의견은 지금처럼 `bk.notes[시트][행]`이 원본이다. 노트에 `id`(고유 문자열), `upd`(고친 시각 ms), `lid`(대사 ID)가 붙는다. 내용이 바뀔 때 화면 쪽은 `touch(note,item)`을 부르고, 지울 때 `dropNote(시트,행)`을 부른다.
- `bk.key`: 대본을 가리키는 이름. 확장자를 뺀 파일 이름이고 새 버전을 열어도 바뀌지 않는다. 사람 사이에서 대본을 맞추는 기준.
- `bk.path`: PC에서 대본 폴더 안의 상대 경로(있을 때만).
- 처리 상태 값: `''`(아직), `'applied'`(반영함), `'hold'`(보류), `'declined'`(반영 안 함). 예전의 `done:true`는 `applied`로 옮긴다.

함수(전역 이름):

```
me() -> 이름 문자열 또는 ''            setMe(name)
touch(note,item)                       dropNote(sheet,row)
threads() -> [T]                       지금 열린 대본(bk, items)의 모든 의견. 대사 순서대로
threadsAt(i) -> [T]                    items[i] 에 붙은 의견
T = {id, by, mine, tags:[], memo, at, st, stBy, stAt, i, lost, snap:{row,n,t,ep?},
     replies:[{id, by, mine, text, at}]}   i 는 items 인덱스. 대사를 못 찾으면 i=-1, lost=true
addReply(opId,text)  delReply(replyId)  setState(opId,st)   모두 저장까지 하고 Promise
people() -> [{name, count, at}]        나를 포함한 의견 낸 사람(지금 대본 기준)
exportMine() -> 문자열                 내 의견 파일(내 모든 대본)
exportAll() -> 문자열                  모두의 의견을 한 파일로(PC에서 폰으로 보낼 때)
importText(text) -> Promise<{people:[이름], added, updated}>   파일 형식이 아니면 한국어 메시지로 throw
makeBackup() -> Promise<Blob>          restoreBackup(file) -> Promise<{books,notes,faces}>
onShareChange(cb)                      의견·답글·상태가 바뀌거나 가져오기가 끝나면 부른다
```

의견 파일(사람마다 하나, UTF-8 JSON, 줄바꿈과 키 순서가 일정해서 SVN 비교가 쉬워야 한다):

```
{"app":"script-reader","v":1,"by":"이름",
 "opinions":[{"id","book","sheet","lid","row","n","t","tags","memo","at","upd"}],
 "replies":[{"id","on","text","at","upd"}],
 "states":[{"on","st","at"}],
 "gone":[{"id","at"}]}
묶음 파일은 {"app":"script-reader","v":1,"all":[사람 파일, ...]}
```

- 합치기: 기록마다 `id`로 맞추고 `upd`가 늦은 것이 이긴다. `gone`에 있으면 지운다. 상태는 모두의 `states` 중 `at`이 가장 늦은 것.
- `by`가 내 이름이면 내 의견(`bk.notes`)에 합친다. 그 대본이 아직 이 기기에 없으면 보관했다가 대본을 열 때 합친다.
- 대사 찾기: `lid` → 같은 행이고 글이 같음 → 글과 화자가 같음 → 못 찾으면 lost.
- 남의 파일 내용은 믿지 않는다: 형식을 검사하고, 화면은 항상 `esc()`를 거친다.

## PC 연결 약속 (앱 포장 담당이 만들고 화면 담당이 쓴다)

웹에서는 `window.desk`가 없다. 있으면 PC 앱이다.

```
desk.root() -> Promise<절대경로|null>        desk.pickRoot() -> Promise<절대경로|null>
desk.list() -> Promise<[{path,name,size,mtime}]>   xlsx xlsm csv, 하위 폴더 포함. path 는 '/' 상대 경로
desk.read(path) -> Promise<ArrayBuffer>
desk.people() -> Promise<[{file,text}]>      _의견/*.json
desk.writeMine(name,text) -> Promise<true>   _의견/<이름>.json 에 안전하게 쓴다
desk.svn('update'|'commit') -> Promise<{ok,how:'tortoise'|'cli'|'none',message}>
desk.openRow(path,sheet,row) -> Promise<{ok,how:'excel'|'opened',message}>
desk.onChange(cb)                            폴더가 바뀌면 부른다
```

- 커밋은 사람이 확인하는 창(TortoiseSVN)을 띄운다. 앱이 몰래 커밋하지 않는다. 대상은 `_의견` 폴더뿐이다.
- 대본 엑셀에는 절대 쓰지 않는다.

## 화면 원칙

`README.md`의 "사용자가 정한 것"과 "디자인 기준"을 그대로 따른다. 추가로:

- PC 폭(1100px 이상)에서는 세 칸: 왼쪽 회차, 가운데 본문, 오른쪽 의견. 폰은 지금 모습을 유지한다.
- 대사 옆에는 누가 의견을 남겼는지만 작게 보이고, 누르면 의견과 답글이 열린다.
- 의견 화면은 처리할 것부터 보여 준다. 사람, 분류, 상태로 거를 수 있다.
