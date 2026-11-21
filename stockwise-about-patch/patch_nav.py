path = "src/components/shop-layout.tsx"
old = '''const DESKTOP_LINKS = [
  { to: "/", label: "Shop", icon: "storefront" },
  { to: "/cart", label: "Cart", icon: "shopping_cart" },
  { to: "/checkout", label: "Checkout", icon: "credit_card" },
  { to: "/about", label: "For Business", icon: "info" },
];'''
old_no_about = '''const DESKTOP_LINKS = [
  { to: "/", label: "Shop", icon: "storefront" },
  { to: "/cart", label: "Cart", icon: "shopping_cart" },
  { to: "/checkout", label: "Checkout", icon: "credit_card" },
];'''
new = '''const DESKTOP_LINKS = [
  { to: "/shop", label: "Shop", icon: "storefront" },
  { to: "/cart", label: "Cart", icon: "shopping_cart" },
  { to: "/checkout", label: "Checkout", icon: "credit_card" },
];'''

try:
    with open(path) as f:
        content = f.read()
except FileNotFoundError:
    print(f"Couldn't find {path} — update the Shop link to \"/shop\" yourself.")
    raise SystemExit(0)

if new in content:
    print(f"{path} already points Shop to /shop — nothing to do.")
elif old in content:
    content = content.replace(old, new)
    with open(path, "w") as f:
        f.write(content)
    print(f"Updated {path}: Shop now points to /shop, removed the old For Business link")
elif old_no_about in content:
    content = content.replace(old_no_about, new)
    with open(path, "w") as f:
        f.write(content)
    print(f"Updated {path}: Shop now points to /shop")
else:
    print(f"Couldn't find the expected DESKTOP_LINKS block in {path} — "
          "it may have changed since. Update the Shop link's \"to\" value to \"/shop\" yourself.")
