//back and reload buttons and account of the top bar
const back_btn = document.getElementById('back-btn');
const reload_btn = document.getElementById('reload-btn');

//max time (ms) waited before reloading, so the button works even if the app is not responding
const RELOAD_TIMEOUT = 1500;

//there is nothing to go back to in the first page opened
back_btn.disabled = window.navigation ? !window.navigation.canGoBack : window.history.length <= 1;
back_btn.addEventListener('click', () => window.history.back());

//the saved data of the page are deleted first, otherwise the same ones would be shown again
reload_btn.addEventListener('click', async () => {
    reload_btn.disabled = true;
    const asset_id = new URLSearchParams(window.location.search).get('asset_id');
    try {
        await Promise.race([
            window.pywebview.api.clear_saved_data(asset_id),
            new Promise(resolve => setTimeout(resolve, RELOAD_TIMEOUT))
        ]);
    } catch (error) {
        console.warn('Saved data not deleted', error);
    }
    window.location.reload();
});

//the first page opened is replaced by the one chosen in the preferences: true if the page is being replaced
async function open_start_page() {
    const start_url = await window.pywebview.api.get_start_url();
    if (!start_url || new URL(start_url, window.location.href).href === window.location.href) return false;
    window.location.replace(start_url);
    return true;
}

//name and picture of the account (also called by the profile window when they change)
function show_account(account) {
    document.getElementById('account-name').textContent = account.name;
    show_account_picture(document.getElementById('account-picture'), account.picture);
    document.getElementById('account-btn').classList.add('loaded');
}

window.addEventListener('pywebviewready', async () => {
    show_account(await window.pywebview.api.get_account());
});

//the profile settings are in a separate window
for (const id of ['account-btn', 'profile-btn']) {
    document.getElementById(id).addEventListener('click', () => window.pywebview.api.open_profile());
}

//a page restored by the browser as it was left could be outdated (e.g. the favorites)
window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
});
