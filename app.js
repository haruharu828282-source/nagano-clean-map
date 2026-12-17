// ========================================
// NAGANO CLEAN MAP
// Supabase接続版
// ========================================


// ① Supabase設定

const SUPABASE_URL = "https://drbipqhuoixjzbinsucb.supabase.co";

// SupabaseのPublishable keyを設定
const SUPABASE_KEY = "sb_publishable_aWDgor8GsMw5dXJxFY3iaw_c0UfEcel";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


// ② カテゴリー設定

const colors = {
    can: "#e35b50",
    bottle: "#e3b63f",
    plastic: "#438bd1",
    other: "#39966a"
};

const labels = {
    can: "空き缶",
    bottle: "ペットボトル",
    plastic: "紙・プラスチック",
    other: "その他"
};


// ③ 地図の設定

const leafletMap = L.map("map").setView(
    [36.6513, 138.181],
    9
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


// ⑥ Supabaseから投稿データを読み込む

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
        category: report.category,
        description: report.description,
        createdAt: report.created_at
    }));

    render();
}


// ⑦ 投稿データを地図と一覧に表示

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
                icon: markerIcon(report.category)
            }
        ).addTo(leafletMap);

        const detail = `
            <strong>${escapeHtml(labels[report.category] || "その他")}</strong><br>
            ${escapeHtml(report.description || "説明なし")}<br>
            <small>${new Date(report.createdAt).toLocaleString("ja-JP")}</small>
        `;

        marker.bindPopup(detail);

        markers.push(marker);
        markerById[report.id] = marker;
    });


    // 投稿件数

    document.getElementById("totalCount").textContent =
        reports.length;


    // 投稿一覧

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
            labels[report.category] || "その他";


        const desc = document.createElement("div");

        desc.textContent =
            report.description || "説明なし";


        const meta = document.createElement("div");

        meta.className = "report-meta";

        meta.textContent =
            `${report.lat.toFixed(4)}, ${report.lng.toFixed(4)} ・ ` +
            `${new Date(report.createdAt).toLocaleDateString("ja-JP")}`;


        li.append(title, desc, meta);


        // 一覧をクリックすると地図が移動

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


// ⑧ 地図をクリックして投稿場所を選択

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


// ⑨ 投稿機能

document.getElementById("reportForm").addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        if (!selectedPoint) {
            alert("先に地図をクリックして投稿場所を選択してください。");
            return;
        }

        const category =
            document.getElementById("category").value;

        const description =
            document.getElementById("description").value.trim();


        if (!colors[category]) {
            alert("ゴミの種類を選択してください。");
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
                    category: category,
                    description: description
                });

            if (error) {
                console.error("投稿エラー:", error);

                alert("投稿に失敗しました。接続設定を確認してください。");
                return;
            }


            alert(
                "投稿を受け付けました！\n確認が完了すると地図に表示されます。"
            );


            document.getElementById("description").value = "";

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


// ⑩ 現在地表示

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


// ⑪ 共有データ消去ボタン

document.getElementById("clearBtn").addEventListener(
    "click",
    () => {

        alert(
            "このボタンから共有データを削除することはできません。\nSupabaseのデータは管理者が確認してください。"
        );
    }
);


// ⑫ 初期読み込み

loadReports();