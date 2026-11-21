#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ ! -f "package.json" ]; then
  echo "Run this from your project root (the folder with package.json in it)."
  exit 1
fi

mkdir -p src/routes

# 1. Move the CURRENT shop page (index.tsx) to shop.tsx, and fix its route path.
if [ -f "src/routes/index.tsx" ]; then
  mv src/routes/index.tsx src/routes/shop.tsx
  python3 - << 'PYEOF'
path = "src/routes/shop.tsx"
with open(path) as f:
    content = f.read()
if 'createFileRoute("/shop")' in content:
    print(f"{path} already routes to /shop — nothing to do.")
elif 'createFileRoute("/")' in content:
    content = content.replace('createFileRoute("/")', 'createFileRoute("/shop")')
    with open(path, "w") as f:
        f.write(content)
    print(f"Moved your shop page to {path} and updated its route to /shop")
else:
    print(f"Moved src/routes/index.tsx to {path}, but couldn't find createFileRoute(\"/\") "
          "to update automatically — check the route path inside that file by hand.")
PYEOF
else
  echo "No existing src/routes/index.tsx found to move — skipping that step."
fi

# 2. Add the new page as the homepage (index.tsx)
cp "$SCRIPT_DIR/about.tsx" src/routes/index.tsx
echo "Added the new page as src/routes/index.tsx (now the homepage)"

# 3. Patch the nav: Shop link now points to /shop, and the old "For Business"
#    link is removed since home now serves that purpose.
python3 "$SCRIPT_DIR/patch_nav.py"

echo ""
echo "IMPORTANT — check these by hand, since this script can't see every file:"
echo "  Any OTHER link in your code that points to \"/\" expecting the SHOP"
echo "  (e.g. a 'Continue shopping' link in cart.tsx, a breadcrumb in product.tsx,"
echo "  or an order-confirmation redirect) now needs to point to \"/shop\" instead,"
echo "  since \"/\" is the new landing page, not the shop."
