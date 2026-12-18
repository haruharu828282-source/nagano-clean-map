// ========================================
// NAGANO CLEAN MAP
// Supabase接続版・複数カテゴリー・通報機能
// ========================================


// ① Supabase設定

const SUPABASE_URL = "https://drbipqhuoixjzbinsucb.supabase.co";

// 現在使用しているPublishable keyを入れる
const SUPABASE_KEY = "sb_publishable_aWDgor8GsMw5dXJxFY3iaw_c0UfEcel";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ② カテゴリー設定

const colors = {
    can: "#e35b50",
    bottle: "#e3b63f",
    other: "#39966a"
};

const labels = {
    can: "空き缶",
    bottle: "ペットボトル",
    other: "その他のゴミ"
};


function getCategories(category) {

    if (!category) return [];

    return [...new Set(
        String(category)
            .split(",")
            .map(value => value.trim())
            .map(value => value === "plastic" ? "other" : value)
            .filter(value => colors[value])
    )];
}


function getCategoryNames(category) {

    return getCategories(category)
        .map(value => labels[value])
        .join("・");
}


// ③ 地図の設定

const leafletMap = L.map("map").setView(
    [36.64480, 138.19894],
    13
);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(leafletMap);


let selectedPoint = null;
let selectionMarker = null;
let markers = [];
let reports = [];


// ④ HTML表示用の安全処理

function escapeHtml(value) {

    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

}


// ⑤ マーカーのデザイン

function markerIcon(category) {

    return L.divIcon({

        className: "",

        html: `<span style="
            display:block;
            width:17px;
            height:17px;
            border:2px solid white;
            border-radius:50%;
            background:${colors[category] || colors.other};
            box-shadow:0 1px 5px #5558
        "></span>`,

        iconSize: [17, 17],
        iconAnchor: [8, 8]

    });

}


// ⑥ 通報フォームを作成

function createReportModal() {

    if (document.getElementById("reportModal")) return;

    const modal = document.createElement("div");

    modal.id = "reportModal";

    modal.style.cssText = `
        display:none;
        position:fixed;
        inset:0;
        background:rgba(0,0,0,0.55);
        z-index:10000;
        align-items:center;
        justify-content:center;
        padding:20px;
    `;

    modal.innerHTML = `
        <div style="
            background:white;
            padding:24px;
            border-radius:12px;
            width:100%;
            max-width:420px;
            box-shadow:0 5px 25px #0003;
        ">

            <h2 style="margin-top:0;">投稿を通報する</h2>

            <p>通報する理由を選択してください。</p>

            <form id="flagForm">

                <select
                    id="flagReason"
                    required
                    style="
                        width:100%;
                        padding:12px;
                        margin-bottom:15px;
                    "
                >
                    <option value="">理由を選択</option>
                    <option value="誤情報">誤情報</option>
                    <option value="個人情報">個人情報</option>
                    <option value="不適切な内容">不適切な内容</option>
                    <option value="その他">その他</option>
                </select>

                <label for="flagDetails">
                    詳細（任意）
                </label>

                <textarea
                    id="flagDetails"
                    maxlength="500"
                    rows="4"
                    placeholder="通報理由の詳細を入力してください。"
                    style="
                        width:100%;
                        box-sizing:border-box;
                        padding:10px;
                        margin-top:8px;
                        margin-bottom:15px;
                        resize:vertical;
                    "
                ></textarea>

                <div style="
                    display:flex;
                    gap:10px;
                ">

                    <button
                        type="submit"
                        id="flagSubmit"
                        style="
                            flex:1;
                            padding:12px;
                            background:#d9534f;
                            color:white;
                            border:0;
                            border-radius:6px;
                            cursor:pointer;
                        "
                    >
                        通報する
                    </button>

                    <button
                        type="button"
                        id="flagCancel"
                        style="
                            flex:1;
                            padding:12px;
                            border:1px solid #ccc;
                            background:white;
                            border-radius:6px;
                            cursor:pointer;
                        "
                    >
                        キャンセル
                    </button>

                </div>

            </form>
        </div>
    `;

    document.body.appendChild(modal);


    document.getElementById("flagCancel").addEventListener(
        "click",
        closeReportModal
    );


    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeReportModal();
        }

    });


    document.getElementById("flagForm").addEventListener(
        "submit",
        submitReportFlag
    );

}


// 通報対象のID

let selectedReportId = null;


// 通報フォームを開く

function openReportModal(reportId) {

    selectedReportId = reportId;

    document.getElementById("flagReason").value = "";

    document.getElementById("flagDetails").value = "";

    document.getElementById("reportModal").style.display = "flex";

}


// 通報フォームを閉じる

function closeReportModal() {

    document.getElementById("reportModal").style.display = "none";

    selectedReportId = null;

}


// ⑦ 通報をSupabaseに保存

async function submitReportFlag(event) {

    event.preventDefault();

    if (!selectedReportId) return;


    const reason = document.getElementById("flagReason").value;

    const details = document.getElementById("flagDetails").value.trim();

    const button = document.getElementById("flagSubmit");


    if (!reason) {

        alert("通報理由を選択してください。");

        return;

    }


    button.disabled = true;

    button.textContent = "送信中...";


    try {

        const { error } = await supabaseClient
            .from("report_flags")
            .insert({

                target_report_id: selectedReportId,

                reason: reason,

                details: details

            });


        if (error) {

            console.error("通報エラー:", error);

            alert("通報に失敗しました。\n" + error.message);

            return;

        }


        alert("通報を受け付けました。ご協力ありがとうございます。");

        closeReportModal();

    } catch (error) {

        console.error("通信エラー:", error);

        alert("通信に失敗しました。");

    } finally {

        button.disabled = false;

        button.textContent = "通報する";

    }

}


// ⑧ 通報ボタンのHTML

function reportButton(reportId) {

    return `
        <button
            type="button"
            class="report-flag-button"
            data-report-id="${escapeHtml(reportId)}"
            style="
                margin-top:10px;
                padding:6px 12px;
                background:#fff;
                color:#c0392b;
                border:1px solid #c0392b;
                border-radius:5px;
                cursor:pointer;
            "
        >
            ⚑ 通報する
        </button>
    `;

}


// ⑨ Supabaseから投稿データを読み込む

async function loadReports() {

    const { data, error } = await supabaseClient
        .from("reports")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: true });


    if (error) {

        console.error("投稿データ読み込みエラー:", error);

        alert("投稿データを読み込めませんでした。接続設定を確認してください。");

        return;

    }


    reports = (data || []).map(report => ({

        id: report.id,

        lat: report.latitude,

        lng: report.longitude,

        category: getCategories(report.category),

        description: report.description,

        createdAt: report.created_at

    }));


    render();

}


// ⑩ 投稿データを地図と一覧に表示

function render() {

    markers.forEach(marker => {

        leafletMap.removeLayer(marker);

    });

    markers = [];


    const markerById = {};


    reports.forEach(report => {

        const marker = L.marker(

            [report.lat, report.lng],

            {

                icon: markerIcon(
                    report.category[0] || "other"
                )

            }

        ).addTo(leafletMap);


        const detail = `

            <strong>
                ${escapeHtml(
                    getCategoryNames(report.category) || "その他のゴミ"
                )}
            </strong>

            <br>

            ${escapeHtml(report.description || "説明なし")}

            <br>

            <small>
                ${new Date(report.createdAt).toLocaleString("ja-JP")}
            </small>

            <br>

            ${reportButton(report.id)}

        `;


        marker.bindPopup(detail);


        markers.push(marker);

        markerById[report.id] = marker;

    });


    document.getElementById("totalCount").textContent =
        reports.length;


    const list = document.getElementById("reportList");

    list.innerHTML = "";


    if (reports.length === 0) {

        list.innerHTML =
            '<li class="empty">まだ投稿はありません。</li>';

        return;

    }


    [...reports].reverse().slice(0, 8).forEach(report => {

        const li = document.createElement("li");


        const title = document.createElement("strong");

        title.textContent =
            getCategoryNames(report.category) || "その他のゴミ";


        const desc = document.createElement("div");

        desc.textContent =
            report.description || "説明なし";


        const meta = document.createElement("div");

        meta.className = "report-meta";

        meta.textContent =
            `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)} ・ ` +
            `${new Date(report.createdAt).toLocaleDateString("ja-JP")}`;


        const button = document.createElement("button");

        button.type = "button";

        button.textContent = "⚑ 通報する";

        button.style.cssText = `
            margin-top:8px;
            padding:5px 10px;
            background:white;
            color:#c0392b;
            border:1px solid #c0392b;
            border-radius:5px;
            cursor:pointer;
        `;


        button.addEventListener("click", event => {

            event.stopPropagation();

            openReportModal(report.id);

        });


        li.append(title, desc, meta, button);


        li.addEventListener("click", () => {

            leafletMap.setView(

                [report.lat, report.lng],

                16

            );


            if (markerById[report.id]) {

                markerById[report.id].openPopup();

            }

        });


        li.style.cursor = "pointer";

        list.appendChild(li);

    });

}


// ⑪ 地図上の通報ボタン

document.addEventListener("click", event => {

    const button = event.target.closest(".report-flag-button");

    if (!button) return;

    openReportModal(button.dataset.reportId);

});


// ⑫ 地図をクリックして投稿場所を選択

leafletMap.on("click", event => {

    selectedPoint = event.latlng;


    if (selectionMarker) {

        leafletMap.removeLayer(selectionMarker);

    }


    selectionMarker = L.marker(selectedPoint)

        .addTo(leafletMap);


    document.getElementById("selectedLocation").textContent =

        `選択した場所：${selectedPoint.lat.toFixed(5)}, ${selectedPoint.lng.toFixed(5)}`;

});


// ⑬ 投稿機能

document.getElementById("reportForm").addEventListener(

    "submit",

    async event => {

        event.preventDefault();


        if (!selectedPoint) {

            alert("先に地図をクリックして投稿場所を選択してください。");

            return;

        }


        const categories = Array.from(

            document.querySelectorAll('input[name="category"]:checked')

        ).map(input => input.value);


        const description =

            document.getElementById("description").value.trim();


        if (

            categories.length === 0 ||

            categories.some(category => !colors[category])

        ) {

            alert("ゴミの種類を1つ以上選択してください。");

            return;

        }


        const submitButton =

            event.currentTarget.querySelector('[type="submit"]');


        if (submitButton) {

            submitButton.disabled = true;

        }


        try {

            const { error } = await supabaseClient

                .from("reports")

                .insert({

                    latitude: selectedPoint.lat,

                    longitude: selectedPoint.lng,

                    category: categories.join(","),

                    description: description

                });


            if (error) {

                console.error("投稿エラー:", error);

                alert(
                    "投稿に失敗しました。\n" +
                    "エラー内容：" + error.message
                );

                return;

            }


            alert(

                "投稿を受け付けました！\n確認が完了すると地図に表示されます。"

            );


            document.getElementById("description").value = "";


            document.querySelectorAll('input[name="category"]').forEach(input => {

                input.checked = false;

            });


            selectedPoint = null;


            if (selectionMarker) {

                leafletMap.removeLayer(selectionMarker);

                selectionMarker = null;

            }


            document.getElementById("selectedLocation").textContent =

                "場所：未選択";


            await loadReports();


        } catch (error) {

            console.error("通信エラー:", error);

            alert("通信に失敗しました。インターネット接続を確認してください。");


        } finally {

            if (submitButton) {

                submitButton.disabled = false;

            }

        }

    }

);


// ⑭ 現在地表示

document.getElementById("locateBtn").addEventListener(

    "click",

    () => {

        if (!navigator.geolocation) {

            alert("このブラウザでは現在地を取得できません。");

            return;

        }


        navigator.geolocation.getCurrentPosition(

            position => {

                leafletMap.setView(

                    [

                        position.coords.latitude,

                        position.coords.longitude

                    ],

                    15

                );

            },


            () => {

                alert("現在地を取得できませんでした。");

            }

        );

    }

);


// ⑮ 共有データ消去ボタン

document.getElementById("clearBtn").addEventListener(

    "click",

    () => {

        alert(

            "このボタンから共有データを削除することはできません。\nSupabaseのデータは管理者が確認してください。"

        );

    }

);


// ⑯ 初期読み込み

createReportModal();

loadReports();
