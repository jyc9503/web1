# 대본 리더 v1 스펙

이동 중에는 폰으로 대본을 읽으며 의견을 남기고, 회사에서는 PC로 팀 의견을 모아 보고 처리한다.

상태: `확정`은 사용자가 정한 것, `검증필요`는 Claude가 정한 것.

## 범위

| 내용 | 상태 |
|---|---|
| 첫 버전은 뷰어와 팀 의견 공유만 확실하게 한다 | 확정 |
| 대본 작성은 나중 버전, 복선 관리는 그 뒤. 첫 버전에 넣지 않는다 | 확정 |
| 쓰는 사람은 2~5명 | 확정 |
| PC는 파이썬으로 실행한다(회사 PC에 파이썬이 권장된다). 폰은 아이폰과 안드로이드가 섞여 있다 | 확정 |
| 폰은 웹앱(홈 화면에 추가)으로 한다 | 검증필요 |
| 대본은 시나리오 팀이 쓰는 git 브랜치에 엑셀로 있고 줄마다 고유 ID 열이 있다 | 확정 |
| 서버는 두지 않는다. 의견 파일을 그 git 브랜치에 올려 나눈다 | 확정 |
| 의견에는 처리 상태, 답글, 엑셀 행 위치로 이동이 있다 | 확정 |
| 이름이 같으면 같은 사람으로 본다(폰과 PC를 잇는 기준) | 검증필요 |
| 의견 폴더는 대본 폴더 안의 `_의견` | 확정 |

## 사용 흐름

1. **폰:** 대본을 열어 읽고, 대사를 눌러 분류와 메모를 남긴다. 회사에 오면 "의견 보내기"로 의견 파일을 PC로 보낸다.
2. **PC:** 처음 한 번 git 대본 폴더와 내 이름을 정한다. 폴더의 대본이 서재에 나온다. 폰에서 온 의견 파일을 가져오면 내 의견에 합쳐지고 `_의견/<이름>.json`에 저장된다. "의견 올리기"를 누르면 올라갈 내용을 확인한 뒤 내 의견 파일만 커밋해서 보낸다.
3. **작가:** "새로 받기" 후 대본을 열면 모두의 의견이 대사 옆에 보인다. 의견마다 반영함·보류·반영 안 함을 정하고 답글을 단다. "엑셀에서 열기"로 그 행을 바로 연다.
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
- 폰에서 이름이 같은 다른 대본을 따로 추가하면 `bk.id`가 `:2/파일 이름`이다. `key`는 같다.
- 새 버전을 비교할 때 ID가 같은 줄의 절반 넘게 글이 딴판이면 ID를 믿지 않고 글로만 맞춘다(몇 줄만 크게 고친 것은 ID로 따라간다).
- 열 설정에 `cfg.map.type`(텍스트 타입), `cfg.map.show`(표시 이름)가 있다. 없으면 -1, 예전 설정에는 없으므로 제목 줄에서 찾아 채운다. 대사와 화자를 제목과 값으로 모두 확인하면 열 선택 화면을 건너뛴다. 대사 열이 타입이나 대사수로 잘못 저장된 설정만 자동으로 바로잡는다.
- 항목의 `k`: `ch` 화 제목, `end` 화 끝, `loc` 장소, `cap` 얼굴 없는 글, `ask` 주인공의 선택지, `sum`·`opt`(번호는 `no`) 갈림길, `memo` 연출 메모(글은 `d`에 있고 글자 수에서 빠진다). 없으면 보통 글이다. `show`는 표시 이름, `it`는 기울임 자리 `[[시작,끝]]`.
- `bk.path`: PC에서 대본 폴더 안의 상대 경로(있을 때만).
- 처리 상태 값: `''`(아직), `'applied'`(반영함), `'hold'`(보류), `'declined'`(반영 안 함). 예전의 `done:true`는 `applied`로 옮긴다.

함수(전역 이름):

```
me() -> 이름 문자열 또는 ''            setMe(name) -> Promise. 이미 있는 이름이면 그 사람의 의견이 내 것이 되므로 names() 로 먼저 확인받는다
names() -> [이름]                      이 기기가 아는 모든 사람(나 포함)
shareOpen() -> Promise                 대본을 연 뒤(migrate 다음, 화면을 그리기 전) 부른다. 보관하던 내 의견을 대사에 붙인다
dropBook(id, forever) -> Promise       대본 삭제. 의견은 보관한다(내 의견 파일에 계속 들어간다). forever 면 의견까지 팀에서 지운다
touch(note,item)                       dropNote(sheet,row)
threads() -> [T]                       지금 열린 대본(bk, items)의 모든 의견. 대사 순서대로
threadsAt(i) -> [T]                    items[i] 에 붙은 의견
T = {id, by, mine, tags:[], memo, at, st, stBy, stAt, i, lost, snap:{row,n,t,ep?},
     upd, sheet, key, replies:[{id, by, mine, text, at}]}   내 의견을 지울 때 dropNote(T.sheet, T.key).    i 는 items 인덱스. 대사를 못 찾으면 i=-1, lost=true
addReply(opId,text)  delReply(replyId)  setState(opId,st)   모두 저장까지 하고 Promise
people() -> [{name, count, at}]        나를 포함한 의견 낸 사람(지금 대본 기준)
exportMine() -> 문자열                 내 의견 파일(내 모든 대본)
exportAll() -> 문자열                  모두의 의견을 한 파일로(PC에서 폰으로 보낼 때)
importText(text) -> Promise<{people:[이름], added, updated, replies, states}>   added·updated 는 의견만, replies·states 는 바뀐 답글·처리 수.   파일 형식이 아니면 한국어 메시지로 throw
makeBackup() -> Promise<Blob>          restoreBackup(file) -> Promise<{books,notes,faces}>
elsewhere() -> {sheets:[{name,count}], others:[{key,path,count,names:[이름]}]}
                                       지금 대본의 다른 시트에 있는 의견 수, 이 기기의 어느 대본에도 맞지 않는 의견(처리 전 기준 아님, 모두)
linkBook(key,path?) -> Promise         맞지 않던 의견을 지금 열린 대본에 잇는다
Share.core.hold() -> {end(), undo(id?)}   잇기 전 상태를 들고 있다가 되돌린다. end() 뒤에 남기거나 받은 것은 되돌려도 남는다
Share.core.fit([{key,path}],대본) -> Promise<{n,hit}>   그 의견들 가운데 글이 대본에 있는 수. 넷 중 하나가 안 되면 잇기 전에 묻는다
onShareChange(cb)                      의견·답글·상태가 바뀌거나 가져오기가 끝나면 부른다
```

의견 파일(사람마다 하나, UTF-8 JSON, 줄바꿈과 키 순서가 일정해서 git 비교가 쉬워야 한다):

```
{"app":"script-reader","v":1,"by":"이름",
 "opinions":[{"id","book","path"?,"sheet","lid","row","n","t","tags","memo","at","upd"}],
 "replies":[{"id","on","text","at","upd"}],
 "states":[{"on","st","at"}],
 "gone":[{"id","at","to"?}],"was":["예전 이름"]?,
 "links":[{"book","path"?,"to","toPath"?,"at"}]?}   ?는 있을 때만. to 는 한 줄에 두 기기가 남긴 의견을 합쳤을 때 합쳐진 쪽. was 는 by 다음에 온다
묶음 파일은 {"app":"script-reader","v":1,"all":[사람 파일, ...]}
```

- 합치기: 기록마다 `id`로 맞추고 `upd`가 늦은 것이 이긴다. `gone`에 있으면 나중에 고쳤더라도 지운다. 상태는 모두의 `states` 중 `at`이 가장 늦은 것.
- `by`가 내 이름이면 내 의견(`bk.notes`)에 합친다. 그 대본이 아직 이 기기에 없으면 보관했다가 대본을 열 때 합친다.
- `path`는 PC에서 남기거나 PC의 대본에 붙은 의견에만 생긴다. 이름(`book`)이 같은 대본이 여럿이면 `path`가 같은 쪽, `path`가 없거나 모르는 경로면 대사 글이 똑같은 쪽에만 붙인다. 의견에 `path`가 있고 대본에 없을 때(폰)도 대본이 하나뿐이라도 글이 맞아야 붙인다. 경로가 다른 묶음의 절반 넘게 글이 맞으면 폴더를 옮긴 같은 대본으로 본다.
- `links`는 이름이 다른 대본을 이은 별칭이다. 의견의 `book`은 바꾸지 않는다. 내가 이은 것은 모두 보이고, 남이 이은 것은 글이 맞는 의견만 보인다. 옛 이름의 대본에 남아 있던 내 의견도 같은 규칙으로 따라온다. 이은 뒤 되돌릴 수 있는 8초 동안은 내 의견 파일을 내보내지 않는다(나간 `links`는 다시 들어온다).
- 이름이 달라도 긴 ID(영문·숫자 10자 이상)가 거의 다 있고 글이 60% 이상 그대로면 같은 대본으로 자동으로 잇는다. ID가 없으면 10자 이상 대사 넷 이상이 90% 그대로여야 한다. 맞는 대본이 둘 이상이면 잇지 않고 묻는다. 이 연결(`auto`)은 이 기기에만 두고 내보내지 않으며, 사람이 이은 `links`가 먼저다.
- 시트마다 자리를 확인한 파일의 표식을 `bk.vers[시트]`에 둔다. 표식이 지금 파일과 다르면 행 번호를 믿지 않고 내 의견도 다시 찾는다.
- 대사 찾기: `lid` → 같은 행이고 글이 같음 → 글과 화자가 같음 → 못 찾으면 lost.
- 남의 파일 내용은 믿지 않는다: 형식을 검사하고, 화면은 항상 `esc()`를 거친다.

## PC 연결 약속 (앱 포장 담당이 만들고 화면 담당이 쓴다)

웹에서는 `window.desk`가 없다. 있으면 PC 앱이다.

```
desk.root() -> Promise<절대경로|null>        desk.pickRoot() -> Promise<절대경로|null>
desk.list() -> Promise<[{path,name,size,mtime}]>   xlsx xlsm csv, 하위 폴더 포함. path 는 '/' 상대 경로
desk.read(path) -> Promise<ArrayBuffer>
desk.people() -> Promise<[{file,text}]>      _의견/*.json + 서버에 올라온 것 + 아직 안 올린 내 것. 같은 file 이 여러 번 나올 수 있다
desk.writeMine(name,text) -> Promise<true>   _의견/<이름>.json. git 폴더면 올릴 때까지 앱 폴더에 둔다
desk.git() -> Promise<{ok,branch,remote,behind,mine,message}>   지금 상태. git 폴더가 아니면 ok:false
                                             behind 내 의견 말고 새로 받을 커밋 수, mine 안 올린 내 의견이 있으면 true
desk.pull() -> Promise<{ok,message}>         새로 받기. 작업 중인 엑셀이 있으면 건드리지 않고 알린다
desk.push() -> Promise<{ok,message}>         내 의견 파일 하나만 커밋해서 올린다. 화면에서 확인받은 뒤 부른다
                                             merge:true 면 people() 을 합치고 writeMine 한 뒤 다시 부른다
desk.openRow(path,sheet,row) -> Promise<{ok,how:'excel'|'opened',message}>
desk.onChange(cb)                            폴더가 바뀌면 부른다
```

- 올리기 전에 화면에서 브랜치 이름과 올라갈 내용을 보여 주고 확인받는다. 대상은 내 의견 파일 하나뿐이고, 강제 푸시와 브랜치 전환은 하지 않는다.
- 대본 엑셀에는 절대 쓰지 않는다.

## 화면 원칙

`README.md`의 "사용자가 정한 것"과 "디자인 기준"을 그대로 따른다. 추가로:

- PC 폭(1100px 이상)에서는 세 칸: 왼쪽 회차, 가운데 본문, 오른쪽 의견. 폰은 지금 모습을 유지한다.
- 대사 옆에는 누가 의견을 남겼는지만 작게 보이고, 누르면 의견과 답글이 열린다.
- 의견 화면은 처리할 것부터 보여 준다. 사람, 분류, 상태로 거를 수 있다.
