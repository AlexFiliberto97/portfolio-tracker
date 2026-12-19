//asset to remove and its portfolio
let info = null;

document.getElementById('cancel-btn').addEventListener('click', () => window.pywebview.api.close_remove_asset());
document.getElementById('remove-btn').addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    await window.pywebview.api.remove_portfolio_asset(info.portfolio_id, info.asset_id);
    await window.pywebview.api.close_remove_asset();
});

window.addEventListener('pywebviewready', async () => {
    info = await window.pywebview.api.get_asset_to_remove();
    document.getElementById('remove-title').textContent = `Remove ${info.asset_name}?`;
    document.getElementById('remove-message').textContent = `All its purchases will be deleted from "${info.portfolio_name}".`;
});
