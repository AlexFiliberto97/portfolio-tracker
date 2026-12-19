//side (px) of the saved pictures: the photos are cropped and resized, so the pages stay fast
const PICTURE_SIZE = 256;

//square image (data url) with the center of the photo
async function crop_picture(file) {
    const photo = await createImageBitmap(file);
    const side = Math.min(photo.width, photo.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = PICTURE_SIZE;
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, PICTURE_SIZE, PICTURE_SIZE);
    return canvas.toDataURL('image/png');
}
