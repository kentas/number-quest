const STORAGE_KEY = "numberQuestData";

const MISSING_ENDINGS = [42, 49];

let showAllHistory = false;

let data = JSON.parse(localStorage.getItem(STORAGE_KEY));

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

if (!data.bonusQuest) {
    data.bonusQuest = { number: null };
}

const KANA_LIST = Array.from(
    "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるろわをん"
);

// 通常は使われない文字、またはレアな文字
const KANA_RARE = ["お", "し", "へ", "ん", "よ", "れ", "を"];

const KANA_TRIVIA = {
    "わ": "「わ」はレンタカー用です。",
    "れ": "「れ」は軽自動車では黒ナンバー（事業用）、普通車では北海道や沖縄など「わ」が足りない地域のレンタカーで使われるレアな文字です。",
    "り": "「り」は軽自動車の黒ナンバー（事業用）に使われます。",
    "を": "「を」は普通車では事業用、軽自動車では自家用に使われます。見かける機会は少なめです。",
    "よ": "「よ」は駐留軍人用の私有車両に使われる、ごくレアな文字です（全国で20台前後との情報があります）。",
    "お": "「お」は通常使われません。「あ」「す」「む」などと紛らわしいためと言われますが、公式な説明はありません。",
    "し": "「し」は通常使われません。「死」を連想させるためと言われますが、公式な説明はありません。",
    "へ": "「へ」は通常使われません。「屁」の連想や「え」との聞き間違いのためと言われますが、公式な説明はありません。",
    "ん": "「ん」は通常使われません。発音が難しく分かりにくいためと言われますが、公式な説明はありません。"
};
if (!data.kana) {
    data.kana = {};
    KANA_LIST.forEach(k => { data.kana[k] = null; });
    save();
}

ensureBonusQuest();

function save() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
    );
}

function formatTarget(n) {
    return String(n).padStart(4, "＊").replace(/^(.{2})(.{2})$/, "$1-$2");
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

function render() {
    document.getElementById("target").textContent = formatTarget(data.current);
    document.getElementById("progress").textContent = data.current + " / 9999";

    if (data.history.length > 0) {
        const last = [...data.history].reverse().find(item => !item.bonus);
        if (last) {
            const start = new Date(last.date);
            const today = new Date();
            const days = Math.floor((today - start) / (1000 * 60 * 60 * 24));
            document.getElementById("elapsed").textContent = `探索 ${days} 日目`;
        } else {
            document.getElementById("elapsed").textContent = "";
        }
    } else {
        document.getElementById("elapsed").textContent = "";
    }

    const history = document.getElementById("history");
    history.innerHTML = "";
    document.getElementById("historyCount").textContent = data.history.length;
    const maxHistory = showAllHistory ? data.history.length : 5;
    let displayed = 0;

    for (let i = data.history.length - 1; i >= 0 && displayed < maxHistory; i--) {
        displayed++;
        const item = data.history[i];
        let durationText = "";

        if (item.bonus) {
            durationText = " 🎯ボーナス";
        } else if (item.skipped) {
            durationText = " ⏭️スキップ";
        } else {
            let previous = i - 1;
            while (previous >= 0 && data.history[previous].bonus) {
                previous--;
            }
            if (previous >= 0) {
                const currentDate = new Date(item.date);
                const previousDate = new Date(data.history[previous].date);
                const days = Math.floor((currentDate - previousDate) / (1000 * 60 * 60 * 24));
                durationText = ` ★${days}日 ${getTitle(days)}`;
            }
        }

        const div = document.createElement("div");
        div.className = "history-item";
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

        history.appendChild(div);
    }

    document.getElementById("trivia").textContent = getTrivia(data.current);
    renderBonusQuest();
    const skipButton = document.getElementById("skipButton");
    skipButton.style.display = isMissing(data.current) ? "block" : "none";
    renderExtraSpecials();
    renderKana();
    const special42Button = document.getElementById("special42Button");

    if (special42Button) {
        special42Button.textContent =
            data.specials[42]
                ? `☑ 42 ${formatDate(data.specials[42])}`
                : "☐ 42 未発見";

        special42Button.className =
            data.specials[42]
                ? "setup special-found"
                : "setup special-not-found";
    }

    const special49Button = document.getElementById("special49Button");

    if (special49Button) {
        special49Button.textContent =
            data.specials[49]
                ? `☑ 49 ${formatDate(data.specials[49])}`
                : "☐ 49 未発見";

        special49Button.className =
            data.specials[49]
                ? "setup special-found"
                : "setup special-not-found";
    }

    document.getElementById("specialTitle").textContent = hasMissingHunter() ? "🏆 欠番ハンター" : "";
    const historyToggleButton = document.getElementById("historyToggleButton");

    if (historyToggleButton) {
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

function skipCurrent() {
    if (!confirm(`${data.current} をスキップしますか？`)) {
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
    if (data.history.length === 0) {
        return;
    }
    const last = data.history.pop();
    if (last.bonus) {
        data.bonusQuest = { number: last.number };
    } else {
        data.current = last.number;
    }
    save();
    render();
}

function toggleHistory() {
    showAllHistory = !showAllHistory;
    render();
}

function createSeedData() {

    const number = Number(document.getElementById("seedNumber").value);
    const date = document.getElementById("seedDate").value;

    if (!number || !date) {
        alert("番号と日付を入力してください");
        return;
    }

    if (!confirm("現在の履歴をすべて削除して初期データを設定します。よろしいですか？")) {
        return;
    }

    data.current = number + 1;
    data.history = [
        {
            number: number,
            date: new Date(
                date
            ).toISOString()
        }
    ];

    ensureBonusQuest();
    save();
    render();

    alert("初期データを設定しました");
}

function exportData() {

    const backup = {
        exportedAt: new Date().toISOString(),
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

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().split("T")[0];
    a.href = url;
    a.download = `number-quest-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function importData(event) {

    const file = event.target.files[0];

    if (!file) { return; }

    const reader = new FileReader();

    reader.onload =
        function (e) {
            try {
                const backup = JSON.parse(e.target.result);
                if (!backup.data || !Array.isArray(backup.data.history) || typeof backup.data.current !== "number") {
                    throw new Error();
                }

                if (!confirm("現在のデータを上書きしますか？")) {
                    return;
                }

                data = backup.data;

                if (!data.specials) {
                    data.specials = {
                        42: null,
                        49: null
                    };
                }
                if (!data.kana) {
                    data.kana = {};
                    KANA_LIST.forEach(k => { data.kana[k] = null; });
                }
                if (!data.bonusQuest) {
                    data.bonusQuest = { number: null };
                }
                ensureBonusQuest();
                save();
                render();
                alert(`${data.history.length}件の履歴を復元しました`);
            } catch (err) {
                alert("バックアップファイルを読み込めません");
            }
            event.target.value = "";
        };
    reader.readAsText(file);
}

function getTitle(days) {
    if (days === 0) { return "⚡即発見"; }
    if (days <= 2) { return "🐕散歩の友"; }
    if (days <= 6) { return "🏅難所"; }
    if (days <= 13) { return "👑伝説"; }
    if (days <= 29) { return "💀都市伝説"; }
    if (days === 49) { return "🚗✨欠番ハンター49✨"; }
    return "🌟神話級";
}

function getTrivia(number) {
    if (isMissing(number)) {
        return `💡 下2桁${number % 100}は通常交付では欠番として扱われます。希望ナンバーでは取得できます。`;
    }
    return "";
}

function isMissing(n) {
    return MISSING_ENDINGS.includes(n % 100);
}

function ensureBonusQuest() {
    const number = data.bonusQuest && data.bonusQuest.number;
    const isValid = Number.isInteger(number) && number >= 1 && number <= 9999;
    const isCompleted = isValid && data.history.some(item => item.number === number);
    if (!isValid || isMissing(number) || isCompleted) {
        data.bonusQuest = { number: generateBonusNumber(number) };
        save();
    }
}

function generateBonusNumber(excludedNumber) {
    const unavailable = new Set(data.history.map(item => item.number));
    if (Number.isInteger(excludedNumber)) {
        unavailable.add(excludedNumber);
    }

    const candidates = [];
    for (let number = 1; number <= 9999; number++) {
        if (!unavailable.has(number) && !isMissing(number)) {
            candidates.push(number);
        }
    }
    return candidates.length
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : null;
}

function renderBonusQuest() {
    const numberElement = document.getElementById("bonusNumber");
    const captionElement = document.getElementById("bonusCaption");
    const button = document.getElementById("bonusCompleteButton");
    const undoButton = document.getElementById("bonusUndoButton");
    const number = data.bonusQuest.number;
    const formattedNumber = number === null
        ? "CLEAR!"
        : String(number).padStart(4, "＊").replace(/^(.{2})(.{2})$/, "$1-$2");
    numberElement.textContent = formattedNumber;
    captionElement.textContent = number === null
        ? "すべての番号をクリアしました！"
        : "この番号を見つけたら達成！";
    button.style.display = number === null ? "none" : "block";
    undoButton.style.display = "block";
}

function completeBonusQuest() {
    const number = data.bonusQuest.number;
    if (number === null) {
        return;
    }

    data.history.push({
        number,
        date: new Date().toISOString(),
        bonus: true
    });
    data.bonusQuest = { number: generateBonusNumber(number) };
    save();
    render();
}

function undoBonusQuest() {
    let bonusIndex = -1;
    for (let i = data.history.length - 1; i >= 0; i--) {
        if (data.history[i].bonus) {
            bonusIndex = i;
            break;
        }
    }
    if (bonusIndex === -1) {
        return;
    }

    const [lastBonus] = data.history.splice(bonusIndex, 1);
    data.bonusQuest = {
        number: isMissing(lastBonus.number)
            ? generateBonusNumber(lastBonus.number)
            : lastBonus.number
    };
    save();
    render();
}

function renderExtraSpecials() {
    const box = document.getElementById("extraSpecials");
    if (!box) { return; }
    box.innerHTML = "";
    Object.keys(data.specials)
        .map(Number)
        .filter(n => !MISSING_ENDINGS.includes(n) && data.specials[n])
        .sort((a, b) => a - b)
        .forEach(n => {
            const b = document.createElement("button");
            b.className = "setup special-found";
            b.textContent = `☑ ${n} ${formatDate(data.specials[n])}`;
            b.onclick = () => toggleSpecial(n);
            box.appendChild(b);
        });
}

function addExtraSpecial() {
    const input = document.getElementById("extraSpecialNumber");
    const n = Number(input.value);
    if (!Number.isInteger(n) || n < 1 || !isMissing(n)) {
        alert("下2桁が42または49の番号を入力してください");
        return;
    }
    if (data.specials[n]) {
        alert(`${n} は記録済みです`);
        return;
    }
    data.specials[n] = new Date().toISOString();
    input.value = "";
    save();
    render();
}

function toggleSpecial(number) {
    if (data.specials[number]) {
        if (!confirm(`${number}の発見記録を削除しますか？`)) {
            return;
        }
        data.specials[number] = null;
    } else {
        data.specials[number] = new Date().toISOString();
    }
    save();
    render();
}

function renderKana() {
    const grid = document.getElementById("kanaGrid");
    if (!grid) { return; }
    grid.innerHTML = "";
    let found = 0;

    KANA_LIST.forEach(k => {
        const hit = !!data.kana[k];
        if (hit) { found++; }
        const b = document.createElement("button");
        b.textContent = k;
        b.className = "setup " + (hit ? "kana-plate" : "special-not-found")
            + (KANA_RARE.includes(k) ? " kana-rare" : "");
        b.onclick = () => toggleKana(k);
        grid.appendChild(b);
    });

    document.getElementById("kanaProgress").textContent =
        `発見 ${found} / ${KANA_LIST.length}（点線は使われない・レアな文字）`;

    const latest = KANA_LIST
        .filter(k => data.kana[k])
        .sort((a, b) => new Date(data.kana[b]) - new Date(data.kana[a]))[0];
    document.getElementById("plateKana").textContent = latest || "あ";
}

function toggleKana(k) {
    if (data.kana[k]) {
        data.kana[k] = null;
        document.getElementById("kanaTrivia").textContent = "";
    } else {
        data.kana[k] = new Date().toISOString();
        const note = KANA_TRIVIA[k] ? `💡 ${KANA_TRIVIA[k]}` : "";
        document.getElementById("kanaTrivia").textContent = note;
    }
    save();
    renderKana();
}

function hasMissingHunter() {
    return (data.specials[42] && data.specials[49]);
}

render();

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js");
}
