//parts shared by the settings windows (profile and portfolio)
//each page has its own save_picture(picture) function

const picture_input = document.getElementById('picture-input');
const picture_error = document.getElementById('picture-error');

//only one view is visible: e.g. settings or delete confirmation
function show_view(view_id) {
    document.querySelectorAll('.profile-view').forEach(view => view.classList.toggle('invisible', view.id !== view_id));
}
document.querySelectorAll('[data-view]').forEach(button => {
    button.addEventListener('click', () => show_view(button.dataset.view));
});

//without a picture there is nothing to delete, so the upload takes the whole circle
function show_profile_picture(picture) {
    show_account_picture(document.getElementById('profile-picture'), picture);
    document.getElementById('picture-box').classList.toggle('without-picture', !picture);
}

document.getElementById('change-picture-btn').addEventListener('click', () => picture_input.click());
document.getElementById('remove-picture-btn').addEventListener('click', () => {
    picture_error.textContent = '';
    save_picture(null);
});

picture_input.addEventListener('change', async () => {
    const file = picture_input.files[0];
    if (!file) return;
    picture_error.textContent = '';
    let picture;
    try {
        picture = await crop_picture(file);
    } catch (error) {
        picture_error.textContent = 'This image can\'t be opened';
    }
    picture_input.value = '';     //so the same file can be chosen again
    if (picture) await save_picture(picture);
});
