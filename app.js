const STORAGE_KEY = "numberQuestData";

let showAllHistory = false;

let data =
    JSON.parse(
        localStorage.getItem(
            STORAGE_KEY
        )
    );

if (!data) {

    data = {
        current: 49,
        history: [],
        specials: {
            42: null,
            49: null
        }
    };

    save();

}

/*
 * 古いバージョンのデータを移行
 */
if (!data.specials) {

    data.specials = {
        42: null,
        49: null
    };

    save();

}

function save() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
    );

}

function formatTarget(n) {

    return String(n)
        .padStart(4, "＊");

}

function formatDate(d) {

    return new Date(d)
        .toLocaleDateString(
            "ja-JP",
            {
                year: "numeric",
                month: "2-digit",
                day: "2-digit"
            }
        );

}

function render(){

    document.getElementById(
        "target"
    ).textContent =
        formatTarget(
            data.current
        );

    document.getElementById(
        "progress"
    ).textContent =
        data.current + " / 9999";

    if(data.history.length > 0){

        const last =
            data.history[
            data.history.length - 1
                ];

        const start =
            new Date(
                last.date
            );

        const today =
            new Date();

        const days =
            Math.floor(
                (today - start) /
                (1000 * 60 * 60 * 24)
            );

        document.getElementById(
            "elapsed"
        ).textContent =
            `探索 ${days} 日目`;

    }else{

        document.getElementById(
            "elapsed"
        ).textContent =
            "";

    }

    const history =
        document.getElementById(
            "history"
        );

    history.innerHTML = "";

    document.getElementById(
        "historyCount"
    ).textContent =
        data.history.length;

    const maxHistory =
        showAllHistory
            ? data.history.length
            : 5;

    let displayed = 0;

    for(
        let i = data.history.length - 1;
        i >= 0 &&
        displayed < maxHistory;
        i--
    ){

        displayed++;

        const item =
            data.history[i];

        let durationText =
            "";

        if(item.skipped){

            durationText =
                " ⏭️スキップ";

        }else if(i > 0){

            const currentDate =
                new Date(
                    item.date
                );

            const previousDate =
                new Date(
                    data.history[
                    i - 1
                        ].date
                );

            const days =
                Math.floor(
                    (
                        currentDate -
                        previousDate
                    ) /
                    (
                        1000 *
                        60 *
                        60 *
                        24
                    )
                );

            durationText =
                ` ★${days}日 ${getTitle(days)}`;

        }

        const div =
            document.createElement(
                "div"
            );

        div.className =
            "history-item";

        div.innerHTML =
            `
            <div class="history-number">
                ${item.number}
                <span>
                    ${formatDate(item.date)}
                    ${durationText}
                </span>
            </div>
            `;

        history.appendChild(
            div
        );

    }

    document.getElementById(
        "trivia"
    ).textContent =
        getTrivia(
            data.current
        );

    const skipButton =
        document.getElementById(
            "skipButton"
        );

    skipButton.style.display =
        (
            data.current === 42 ||
            data.current === 49
        )
            ? "block"
            : "none";

    const special42Button =
        document.getElementById(
            "special42Button"
        );

    if(special42Button){

        special42Button.textContent =
            data.specials[42]
                ? `☑ 42 ${formatDate(data.specials[42])}`
                : "☐ 42 未発見";

        special42Button.className =
            data.specials[42]
                ? "setup special-found"
                : "setup special-not-found";

    }

    const special49Button =
        document.getElementById(
            "special49Button"
        );

    if(special49Button){

        special49Button.textContent =
            data.specials[49]
                ? `☑ 49 ${formatDate(data.specials[49])}`
                : "☐ 49 未発見";

        special49Button.className =
            data.specials[49]
                ? "setup special-found"
                : "setup special-not-found";

    }

    document.getElementById(
        "specialTitle"
    ).textContent =
        hasMissingHunter()
            ? "🏆 欠番ハンター"
            : "";

    const historyToggleButton =
        document.getElementById(
            "historyToggleButton"
        );

    if(historyToggleButton){

        historyToggleButton.style.display =
            data.history.length > 5
                ? "block"
                : "none";

        historyToggleButton.textContent =
            showAllHistory
                ? "閉じる"
                : "さらに表示";

    }

}
function foundNumber() {

    data.history.push({
        number: data.current,
        date: new Date().toISOString()
    });

    data.current++;

    save();
    render();

}

function skipCurrent(){

    if(
        !confirm(
            `${data.current} をスキップしますか？`
        )
    ){
        return;
    }

    data.history.push({
        number: data.current,
        date: new Date().toISOString(),
        skipped: true
    });

    data.current++;

    save();
    render();

}

function undoLast() {

    if (
        data.history.length === 0
    ) {
        return;
    }

    const last =
        data.history.pop();

    data.current =
        last.number;

    save();
    render();

}

function toggleHistory(){

    showAllHistory =
        !showAllHistory;

    render();

}

function createSeedData() {

    const number =
        Number(
            document.getElementById(
                "seedNumber"
            ).value
        );

    const date =
        document.getElementById(
            "seedDate"
        ).value;

    if (
        !number ||
        !date
    ) {

        alert(
            "番号と日付を入力してください"
        );

        return;

    }

    if (
        !confirm(
            "現在の履歴をすべて削除して初期データを設定します。よろしいですか？"
        )
    ) {
        return;
    }

    data.current =
        number + 1;

    data.history = [
        {
            number: number,
            date: new Date(
                date
            ).toISOString()
        }
    ];

    save();
    render();

    alert(
        "初期データを設定しました"
    );

}

function exportData(){

    const backup = {
        exportedAt:
            new Date()
                .toISOString(),
        data: data
    };

    const blob =
        new Blob(
            [
                JSON.stringify(
                    backup,
                    null,
                    2
                )
            ],
            {
                type:
                    "application/json"
            }
        );

    const url =
        URL.createObjectURL(
            blob
        );

    const a =
        document.createElement(
            "a"
        );

    const today =
        new Date()
            .toISOString()
            .split("T")[0];

    a.href =
        url;

    a.download =
        `number-quest-${today}.json`;

    a.click();

    URL.revokeObjectURL(
        url
    );

}

function importData(event){

    const file =
        event.target.files[0];

    if(!file){
        return;
    }

    const reader =
        new FileReader();

    reader.onload =
        function(e){

            try{

                const backup =
                    JSON.parse(
                        e.target.result
                    );

                if(
                    !backup.data ||
                    !Array.isArray(
                        backup.data.history
                    ) ||
                    typeof backup.data.current !==
                    "number"
                ){
                    throw new Error();
                }

                if(
                    !confirm(
                        "現在のデータを上書きしますか？"
                    )
                ){
                    return;
                }

                data =
                    backup.data;

                if(
                    !data.specials
                ){

                    data.specials = {
                        42: null,
                        49: null
                    };

                }

                save();
                render();

                alert(
                    `${data.history.length}件の履歴を復元しました`
                );

            }catch(err){

                alert(
                    "バックアップファイルを読み込めません"
                );

            }

            event.target.value =
                "";

        };

    reader.readAsText(
        file
    );

}
function getTitle(days){

    if(days === 0){
        return "⚡即発見";
    }

    if(days <= 2){
        return "🐕散歩の友";
    }

    if(days <= 6){
        return "🏅難所";
    }

    if(days <= 13){
        return "👑伝説";
    }

    if(days <= 29){
        return "💀都市伝説";
    }

    if(days === 49){
        return "🚗✨欠番ハンター49✨";
    }

    return "🌟神話級";

}

function getTrivia(number){

    if(number === 42){

        return "💡 下2桁42は通常交付では欠番として扱われます。希望ナンバーでは取得できます。";

    }

    if(number === 49){

        return "💡 下2桁49は通常交付では欠番として扱われます。希望ナンバーでは取得できます。";

    }

    return "";

}

function toggleSpecial(number){

    if(data.specials[number]){

        if(
            !confirm(
                `${number}の発見記録を削除しますか？`
            )
        ){
            return;
        }

        data.specials[number] =
            null;

    }else{

        data.specials[number] =
            new Date()
                .toISOString();

    }

    save();
    render();

}

function hasMissingHunter(){

    return (
        data.specials[42] &&
        data.specials[49]
    );

}
render();

if (
    "serviceWorker" in navigator
) {

    navigator.serviceWorker.register(
        "./service-worker.js"
    );

}
