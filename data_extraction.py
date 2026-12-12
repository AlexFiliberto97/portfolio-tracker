

'''from bs4 import BeautifulSoup
html_doc = open("diox/Delta _ Markets _ Stocks.html", "r").read()
soup = BeautifulSoup(html_doc, 'html.parser')
classe_target = "Container-module__U8yX6W__container"
contenitori = soup.find_all('div', class_=classe_target)
res = {}
res["assets"] = []

# Esempio di ciclo per stampare il contenuto di ognuno
for i, div in enumerate(contenitori, 1):

    ticker = div.find("span", class_="Asset-module__fEKhra__assetShortCode").text
    name = div.find("span", class_="line-clamp-2").text
    img_src = div.find("img").get("src")

    import shutil


    def copy_and_rename(src_path, dest_path, new_name, dio):
        # Copy the file
        shutil.copy(src_path, dest_path)

        # Rename the copied file
        #new_path = f"{dest_path}/{new_name}"
        shutil.move(f"{dest_path}/{src_path.split("/")[-1]}", f"{dest_path}/{dio}.png")


    copy_and_rename(f"diox/{img_src}", f"frontend/images/", f"{ticker}.png", ticker)

    res["assets"].append({
      "asset_id": ticker,
      "asset_name": name,
      "asset_ticker": ticker,
      "asset_isin": "",
      "asset_thumbnail": f"images/{ticker}.png",
      "asset_description": "",
      "asset_tags": [
        "stock_tag"
      ]
    })'''






from PIL import Image
def resize_image_keep_canvas(image_path, output_path, scale_factor=0.5):
    with Image.open(image_path) as img:
        img = img.convert("RGBA")
        orig_w, orig_h = img.size
        new_w = int(orig_w * scale_factor)
        new_h = int(orig_h * scale_factor)
        resized_img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (orig_w, orig_h), (0, 0, 0, 0))
        offset_x = (orig_w - new_w) // 2
        offset_y = (orig_h - new_h) // 2
        canvas.paste(resized_img, (offset_x, offset_y), resized_img)
        canvas.save(output_path, "PNG")


import os
#for f in os.listdir("frontend/images"):
#    resize_image_keep_canvas(f"frontend/images/{f}", f"frocio/{f}", scale_factor=0.66)
    #break
