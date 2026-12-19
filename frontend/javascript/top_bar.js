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

//name and picture of the account (the default picture is left if there isn't one)
window.addEventListener('pywebviewready', async () => {
    const account = await window.pywebview.api.get_account();
    document.getElementById('account-name').textContent = account.name;
    if (account.picture) {
        const image = document.createElement('img');
        image.src = account.picture;
        image.alt = '';
        document.getElementById('account-picture').replaceChildren(image);
    }
    document.getElementById('account-btn').classList.add('loaded');
});

//a page restored by the browser as it was left could be outdated (e.g. the favorites)
window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.location.reload();
});
