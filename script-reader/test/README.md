# 시험

- 데이터: `node script-reader/test/unit/run.js` (`--browser`를 붙이면 실제 화면까지)
- PC 앱: `python3 -m unittest discover -s script-reader/desktop/test`
- 웹앱: `pwa/build.py` 뒤 `node script-reader/pwa/test.js`
- 전체 흐름: `node script-reader/test/e2e/run.js`

브라우저 시험에는 playwright가 필요하다. 시험 대본은 모두 지어낸 것이다.
