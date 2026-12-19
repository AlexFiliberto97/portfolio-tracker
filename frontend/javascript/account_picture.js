//shows the picture of the account, or the silhouette already in the container if there isn't one
function show_account_picture(container, picture) {
    container.querySelector('img')?.remove();
    container.querySelector('svg').classList.toggle('invisible', Boolean(picture));
    if (!picture) return;
    const image = document.createElement('img');
    image.src = picture;
    image.alt = '';
    container.append(image);
}
