
/kiro:spec-requirements " 7スタッドポーカーのWebアプリを作成してください。
- CPU vs 人間の一対一形式。
- 人間には2枚配り、ディーラーであるCPUには5枚配る形式の7スタッドポーカー。
- その他の仕様はお任せします。
- データベースなどは使用しない想定で。Webブラウザをリロードしたらデータが消えて良いです。
- デザインはApple公式アプリでよくありそうな感じに寄せられると嬉しい。
"

git switch -c 7-card-stud-webapp
/kiro:spec-design 7-card-stud-webapp -y
/kiro:spec-task 7-card-stud-webapp -y
タスクリストを承認します。その後、ユーザーに応答を返してください。

npx cc-sdd@latest --lang ja

takt --task "/kiro:spec-impl 7-card-stud-webapp 1"
takt --task "/kiro:spec-impl 7-card-stud-webapp 2"
takt --task "/kiro:spec-impl 7-card-stud-webapp 3"
takt --task "/kiro:spec-impl 7-card-stud-webapp 4"
takt --task "/kiro:spec-impl 7-card-stud-webapp 5"

takt --task "/kiro:spec-impl 7-card-stud-webapp 6"
takt --task "/kiro:spec-impl 7-card-stud-webapp 7"
takt --task "/kiro:spec-impl 7-card-stud-webapp 8"


