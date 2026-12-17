// ========================================
// NAGANO CLEAN MAP
// 管理者ログイン・投稿管理
// ========================================

const SUPABASE_URL = "https://drbipqhuoixjzbinsucb.supabase.co";
const SUPABASE_KEY = "sb_publishable_aWDgor8GsMw5dXJxFY3iaw_c0UfEcel";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");

const labels = {
    can: "空き缶",
    bottle: "ペットボトル",
    plastic: "紙・プラスチック",
    other: "その他"
};

// HTML要素を安全に作る
function createElement(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;
}

// ログイン処理
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    message.textContent = "ログイン中...";

    const { data, error } =
        await supabaseClient.auth.signInWithPassword({
            email,
            password
        });

    if (error) {
        message.textContent = "ログインに失敗しました。";
        console.error(error);
        return;
    }

    if (data.user.app_metadata?.role !== "admin") {
        await supabaseClient.auth.signOut();
        message.textContent = "管理者権限がありません。";
        return;
    }

    message.textContent = "管理者ログインに成功しました！";

    loginForm.style.display = "none";

    showAdminPanel();
});

// 管理画面を表示
function showAdminPanel() {
    const main = document.querySelector("main");

    const panel = document.createElement("section");
    panel.className = "form-card";
    panel.style.marginTop = "20px";

    panel.appendChild(
        createElement("h2", "承認待ちの投稿一覧")
    );

    const reloadButton = createElement(
        "button",
        "一覧を更新",
        "secondary-button"
    );

    reloadButton.type = "button";
    reloadButton.addEventListener("click", loadPendingReports);

    panel.appendChild(reloadButton);

    const reportContainer = document.createElement("div");
    reportContainer.id = "adminReports";

    panel.appendChild(reportContainer);

    const logoutButton = createElement(
        "button",
        "ログアウト",
        "text-button"
    );

    logoutButton.type = "button";
    logoutButton.style.marginTop = "20px";

    logoutButton.addEventListener("click", async () => {
        await supabaseClient.auth.signOut();
        location.reload();
    });

    panel.appendChild(logoutButton);
    main.appendChild(panel);

    loadPendingReports();
}

// 承認待ち投稿を取得
async function loadPendingReports() {
    const container = document.getElementById("adminReports");

    container.replaceChildren(
        createElement("p", "読み込み中...")
    );

    const { data, error } = await supabaseClient
        .from("reports")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error);

        container.replaceChildren(
            createElement("p", "投稿を読み込めませんでした。")
        );

        return;
    }

    container.replaceChildren();

    if (!data || data.length === 0) {
        container.appendChild(
            createElement("p", "現在、承認待ちの投稿はありません。")
        );

        return;
    }

    data.forEach(report => {
        const card = document.createElement("div");

        card.style.borderTop = "1px solid #ddd";
        card.style.padding = "15px 0";

        card.appendChild(
            createElement(
                "h3",
                labels[report.category] || "その他"
            )
        );

        card.appendChild(
            createElement(
                "p",
                report.description || "説明なし"
            )
        );

        card.appendChild(
            createElement(
                "p",
                `緯度：${report.latitude} / 経度：${report.longitude}`
            )
        );

        card.appendChild(
            createElement(
                "small",
                new Date(report.created_at).toLocaleString("ja-JP")
            )
        );

        const approveButton = createElement(
            "button",
            "承認する",
            "primary-button"
        );

        approveButton.type = "button";
        approveButton.style.marginTop = "10px";

        approveButton.addEventListener("click", () => {
            updateStatus(report.id, "approved");
        });

        const rejectButton = createElement(
            "button",
            "却下する",
            "secondary-button"
        );

        rejectButton.type = "button";
        rejectButton.style.margin = "10px";

        rejectButton.addEventListener("click", () => {
            updateStatus(report.id, "rejected");
        });

        card.append(approveButton, rejectButton);
        container.appendChild(card);
    });
}

// 投稿ステータスを変更
async function updateStatus(id, status) {
    const action = status === "approved" ? "承認" : "却下";

    if (!confirm(`この投稿を${action}しますか？`)) {
        return;
    }

    const { data, error } = await supabaseClient
        .from("reports")
        .update({ status })
        .eq("id", id)
        .eq("status", "pending")
        .select("id");

    if (error) {
        console.error(error);
        alert("更新に失敗しました。");
        return;
    }

    if (!data || data.length === 0) {
        alert("投稿を更新できませんでした。権限や投稿状態を確認してください。");
        return;
    }

    alert(`${action}しました！`);

    loadPendingReports();
}