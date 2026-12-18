// ========================================
// NAGANO CLEAN MAP
// 管理者ログイン・投稿管理
// ========================================


// ========================================
// ① Supabase設定
// ========================================

const SUPABASE_URL = "https://drbipqhuoixjzbinsucb.supabase.co";
const SUPABASE_KEY = "sb_publishable_aWDgor8GsMw5dXJxFY3iaw_c0UfEcel";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");


// ========================================
// ② カテゴリー設定
// ========================================

const labels = {
    can: "空き缶",
    bottle: "ペットボトル",
    other: "その他のゴミ",
    plastic: "その他のゴミ"
};

const validCategories = ["can", "bottle", "other", "plastic"];


function getCategories(category) {

    if (!category) return [];

    return [...new Set(
        String(category)
            .split(",")
            .map(value => value.trim())
            .map(value => value === "plastic" ? "other" : value)
            .filter(value => validCategories.includes(value) || value === "other")
    )];

}


function getCategoryNames(category) {

    return getCategories(category)
        .map(value => labels[value] || "その他のゴミ")
        .join("・");

}


// ========================================
// ③ HTML要素作成
// ========================================

function createElement(tag, text, className) {

    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {
        element.className = className;
    }

    return element;

}


// ========================================
// ④ ログイン処理
// ========================================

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


// ========================================
// ⑤ 管理画面
// ========================================

function showAdminPanel() {

    const main = document.querySelector("main");

    const panel = document.createElement("section");

    panel.className = "form-card";
    panel.style.marginTop = "20px";


    // ------------------------------------
    // 承認待ち投稿
    // ------------------------------------

    panel.appendChild(
        createElement("h2", "承認待ちの投稿一覧")
    );

    const reloadButton = createElement(
        "button",
        "承認待ちを再読み込み",
        "secondary-button"
    );

    reloadButton.type = "button";
    reloadButton.addEventListener("click", loadPendingReports);

    panel.appendChild(reloadButton);

    const pendingContainer = document.createElement("div");

    pendingContainer.id = "adminReports";

    panel.appendChild(pendingContainer);


    // ------------------------------------
    // 承認済み投稿管理
    // ------------------------------------

    panel.appendChild(
        createElement("h2", "承認済み投稿の管理")
    );

    panel.appendChild(
        createElement(
            "p",
            "キーワードやカテゴリーで投稿を検索できます。"
        )
    );


    // キーワード検索

    const searchInput = document.createElement("input");

    searchInput.type = "text";
    searchInput.id = "approvedSearch";
    searchInput.placeholder = "説明文をキーワード検索";
    searchInput.style.width = "100%";
    searchInput.style.marginBottom = "10px";

    panel.appendChild(searchInput);


    // カテゴリー検索

    const categorySelect = document.createElement("select");

    categorySelect.id = "approvedCategory";
    categorySelect.style.width = "100%";
    categorySelect.style.marginBottom = "10px";

    const options = [
        ["all", "すべてのカテゴリー"],
        ["can", "空き缶"],
        ["bottle", "ペットボトル"],
        ["other", "その他のゴミ"]
    ];

    options.forEach(([value, label]) => {

        const option = document.createElement("option");

        option.value = value;
        option.textContent = label;

        categorySelect.appendChild(option);

    });

    panel.appendChild(categorySelect);


    // 検索ボタン

    const searchButton = createElement(
        "button",
        "検索する",
        "primary-button"
    );

    searchButton.type = "button";
    searchButton.addEventListener("click", filterApprovedReports);

    panel.appendChild(searchButton);


    // 検索リセット

    const resetButton = createElement(
        "button",
        "検索をリセット",
        "secondary-button"
    );

    resetButton.type = "button";

    resetButton.addEventListener("click", () => {

        searchInput.value = "";
        categorySelect.value = "all";

        filterApprovedReports();

    });

    panel.appendChild(resetButton);


    // 承認済み投稿一覧

    const approvedContainer = document.createElement("div");

    approvedContainer.id = "approvedReports";

    approvedContainer.style.marginTop = "15px";

    // スクロール設定
    approvedContainer.style.maxHeight = "400px";
    approvedContainer.style.overflowY = "auto";
    approvedContainer.style.overflowX = "hidden";

    // 枠のデザイン
    approvedContainer.style.border = "1px solid #ddd";
    approvedContainer.style.borderRadius = "10px";
    approvedContainer.style.padding = "10px";

    panel.appendChild(approvedContainer);


    // ------------------------------------
    // 通報管理
    // ------------------------------------

    panel.appendChild(
        createElement("h2", "ユーザーからの通報")
    );

    panel.appendChild(
        createElement(
            "p",
            "ユーザーから送信された通報を確認できます。"
        )
    );

    const flagReloadButton = createElement(
        "button",
        "通報を再読み込み",
        "secondary-button"
    );

    flagReloadButton.type = "button";
    flagReloadButton.addEventListener("click", loadFlagReports);

    panel.appendChild(flagReloadButton);

    const flagContainer = document.createElement("div");

    flagContainer.id = "adminFlags";
    flagContainer.style.marginTop = "15px";

    panel.appendChild(flagContainer);


    // ------------------------------------
    // ログアウト
    // ------------------------------------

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


    // 初期読み込み

    loadPendingReports();
    loadApprovedReports();
    loadFlagReports();

}


// ========================================
// ⑥ 承認待ち投稿の取得
// ========================================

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
                getCategoryNames(report.category) || "その他のゴミ"
            )
        );

        card.appendChild(
            createElement("p", report.description || "説明なし")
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


        // 承認ボタン

        const approveButton = createElement(
            "button",
            "承認する",
            "primary-button"
        );

        approveButton.type = "button";

        approveButton.addEventListener("click", () => {
            updateStatus(report.id, "approved");
        });


        // 却下ボタン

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


// ========================================
// ⑦ 承認済み投稿の取得
// ========================================

let approvedReportsData = [];


async function loadApprovedReports() {

    const container = document.getElementById("approvedReports");

    container.replaceChildren(
        createElement("p", "読み込み中...")
    );

    const { data, error } = await supabaseClient
        .from("reports")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    if (error) {

        console.error(error);

        container.replaceChildren(
            createElement("p", "承認済み投稿を読み込めませんでした。")
        );

        return;
    }

    approvedReportsData = data || [];

    filterApprovedReports();

}


// ========================================
// ⑧ 承認済み投稿の検索
// ========================================

function filterApprovedReports() {

    const keyword = document
        .getElementById("approvedSearch")
        .value.trim()
        .toLowerCase();

    const selectedCategory = document
        .getElementById("approvedCategory")
        .value;

    const filtered = approvedReportsData.filter(report => {

        const description = (report.description || "").toLowerCase();

        const matchesKeyword = description.includes(keyword);

        const categories = getCategories(report.category);

        const matchesCategory =
            selectedCategory === "all" ||
            categories.includes(selectedCategory);

        return matchesKeyword && matchesCategory;

    });

    renderApprovedReports(filtered);

}


// ========================================
// ⑨ 承認済み投稿の表示
// ========================================

function renderApprovedReports(reports) {

    const container = document.getElementById("approvedReports");

    container.replaceChildren();

    if (reports.length === 0) {

        container.appendChild(
            createElement("p", "該当する投稿はありません。")
        );

        return;
    }

    container.appendChild(
        createElement("p", `${reports.length}件の投稿が見つかりました。`)
    );

    reports.forEach(report => {

        const card = document.createElement("div");

        card.style.borderTop = "1px solid #ddd";
        card.style.padding = "15px 0";

        card.appendChild(
            createElement(
                "h3",
                getCategoryNames(report.category) || "その他のゴミ"
            )
        );

        card.appendChild(
            createElement("p", report.description || "説明なし")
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


        // 編集ボタン

        const editButton = createElement(
            "button",
            "編集する",
            "primary-button"
        );

        editButton.type = "button";
        editButton.style.display = "block";
        editButton.style.marginTop = "10px";

        editButton.addEventListener("click", () => {
            editReport(report, card);
        });


        // 削除ボタン

        const deleteButton = createElement(
            "button",
            "この投稿を削除する",
            "secondary-button"
        );

        deleteButton.type = "button";
        deleteButton.style.display = "block";
        deleteButton.style.marginTop = "10px";

        deleteButton.addEventListener("click", () => {
            deleteReport(report.id);
        });

        card.append(editButton, deleteButton);

        container.appendChild(card);

    });

}


// ========================================
// ⑩ 承認済み投稿の編集
// ========================================

function editReport(report, card) {

    card.replaceChildren();

    card.appendChild(
        createElement("h3", "投稿を編集")
    );


    // 説明文

    const descriptionLabel = createElement("label", "説明文");

    const descriptionInput = document.createElement("textarea");

    descriptionInput.value = report.description || "";
    descriptionInput.style.width = "100%";
    descriptionInput.style.minHeight = "100px";
    descriptionInput.style.marginBottom = "15px";

    card.append(descriptionLabel, descriptionInput);


    // カテゴリー

    card.appendChild(
        createElement("p", "ゴミの種類（複数選択可）")
    );

    const categoryContainer = document.createElement("div");

    const categories = [
        ["can", "空き缶"],
        ["bottle", "ペットボトル"],
        ["other", "その他のゴミ"]
    ];

    const currentCategories = getCategories(report.category);

    categories.forEach(([value, label]) => {

        const categoryLabel = document.createElement("label");

        categoryLabel.style.display = "block";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.value = value;
        checkbox.name = "editCategory";
        checkbox.checked = currentCategories.includes(value);

        categoryLabel.append(
            checkbox,
            document.createTextNode(" " + label)
        );

        categoryContainer.appendChild(categoryLabel);

    });

    card.appendChild(categoryContainer);


    // 保存ボタン

    const saveButton = createElement(
        "button",
        "変更を保存する",
        "primary-button"
    );

    saveButton.type = "button";
    saveButton.style.marginTop = "15px";

    saveButton.addEventListener("click", async () => {

        const selectedCategories = [
            ...categoryContainer.querySelectorAll(
                'input[name="editCategory"]:checked'
            )
        ].map(input => input.value);

        const description = descriptionInput.value.trim();

        if (selectedCategories.length === 0) {

            alert("ゴミの種類を1つ以上選択してください。");

            return;
        }

        if (!description) {

            alert("説明文を入力してください。");

            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "保存中...";

        const { data, error } = await supabaseClient
            .from("reports")
            .update({
                category: selectedCategories.join(","),
                description: description
            })
            .eq("id", report.id)
            .eq("status", "approved")
            .select("id");

        if (error) {

            console.error(error);

            alert("編集に失敗しました。");

            saveButton.disabled = false;
            saveButton.textContent = "変更を保存する";

            return;
        }

        if (!data || data.length === 0) {

            alert("投稿を更新できませんでした。");

            saveButton.disabled = false;
            saveButton.textContent = "変更を保存する";

            return;
        }

        alert("投稿を編集しました！");

        await loadApprovedReports();

    });


    // キャンセルボタン

    const cancelButton = createElement(
        "button",
        "キャンセル",
        "secondary-button"
    );

    cancelButton.type = "button";
    cancelButton.style.margin = "10px";

    cancelButton.addEventListener("click", () => {
        loadApprovedReports();
    });

    card.append(saveButton, cancelButton);

}


// ========================================
// ⑪ 投稿削除
// ========================================

async function deleteReport(id) {

    const confirmed = confirm(
        "この投稿を完全に削除しますか？\n\n削除すると元に戻せません。"
    );

    if (!confirmed) return;

    const { data, error } = await supabaseClient
        .from("reports")
        .delete()
        .eq("id", id)
        .eq("status", "approved")
        .select("id");

    if (error) {

        console.error(error);

        alert("削除に失敗しました。");

        return;
    }

    if (!data || data.length === 0) {

        alert("投稿を削除できませんでした。");

        return;
    }

    alert("投稿を削除しました！");

    await loadApprovedReports();
    await loadFlagReports();

}


// ========================================
// ⑫ 投稿ステータス変更
// ========================================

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

        alert("投稿を更新できませんでした。");

        return;
    }

    alert(`${action}しました！`);

    loadPendingReports();

    if (status === "approved") {
        loadApprovedReports();
    }

}


// ========================================
// ⑬ 通報一覧の取得
// ========================================

async function loadFlagReports() {

    const container = document.getElementById("adminFlags");

    if (!container) return;

    container.replaceChildren(
        createElement("p", "通報を読み込み中...")
    );

    const { data, error } = await supabaseClient
        .from("report_flags")
        .select(`
            *,
            reports (
                id,
                category,
                description,
                latitude,
                longitude,
                status
            )
        `)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("通報読み込みエラー:", error);

        container.replaceChildren(
            createElement("p", "通報を読み込めませんでした。")
        );

        return;
    }

    container.replaceChildren();

    if (!data || data.length === 0) {

        container.appendChild(
            createElement("p", "現在、通報はありません。")
        );

        return;
    }

    data.forEach(flag => {

        const card = document.createElement("div");

        card.style.borderTop = "1px solid #ddd";
        card.style.padding = "15px 0";


        // 通報状態

        card.appendChild(
            createElement(
                "h3",
                flag.status === "pending"
                    ? "未対応の通報"
                    : "対応済みの通報"
            )
        );


        // 通報理由

        card.appendChild(
            createElement("p", `通報理由：${flag.reason}`)
        );


        // 詳細

        card.appendChild(
            createElement(
                "p",
                `詳細：${flag.details || "詳細なし"}`
            )
        );


        // 通報日時

        card.appendChild(
            createElement(
                "small",
                `通報日時：${new Date(flag.created_at).toLocaleString("ja-JP")}`
            )
        );


        // 通報対象の投稿

        const target = flag.reports;

        if (target) {

            card.appendChild(
                createElement("h4", "通報対象の投稿")
            );

            card.appendChild(
                createElement(
                    "p",
                    `カテゴリー：${getCategoryNames(target.category)}`
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    `説明：${target.description || "説明なし"}`
                )
            );

            card.appendChild(
                createElement(
                    "p",
                    `投稿状態：${target.status}`
                )
            );


            // 対象投稿の削除

            if (target.status === "approved") {

                const deleteButton = createElement(
                    "button",
                    "対象の投稿を削除する",
                    "secondary-button"
                );

                deleteButton.type = "button";

                deleteButton.addEventListener("click", async () => {
                    await deleteReport(target.id);
                });

                card.appendChild(deleteButton);

            }

        } else {

            card.appendChild(
                createElement("p", "対象の投稿は削除済みです。")
            );

        }


        // 対応済みにする

        if (flag.status === "pending") {

            const reviewedButton = createElement(
                "button",
                "対応済みにする",
                "primary-button"
            );

            reviewedButton.type = "button";
            reviewedButton.style.marginTop = "10px";

            reviewedButton.addEventListener("click", async () => {

                const confirmed = confirm(
                    "この通報を対応済みにしますか？"
                );

                if (!confirmed) return;

                const { error } = await supabaseClient
                    .from("report_flags")
                    .update({
                        status: "reviewed"
                    })
                    .eq("id", flag.id);

                if (error) {

                    console.error(error);

                    alert("更新に失敗しました。");

                    return;
                }

                alert("対応済みに変更しました！");

                loadFlagReports();

            });

            card.appendChild(reviewedButton);

        }

        container.appendChild(card);

    });

}
