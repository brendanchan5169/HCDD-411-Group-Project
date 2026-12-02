cd backend
npm install
npm run dev


# Backend

This folder is a complete, supplied Express and MongoDB project. Open the extracted
`commerce` folder in VS Code. It already includes the server, HTTP clients,
`package.json`, and sample data. Use Node.js 24 or later.

## Set up the supplied project

Install the supplied project's dependencies once, from the `commerce` folder:

```terminal
npm install
```

Follow `student-setup.md` to configure Atlas and import the sample data. Replace
the connection placeholders in both `server.mjs` and `check-connection.mjs` in your
private working copy.

Check the Atlas connection:

```terminal
npm run check
```

A successful check prints `check-connection.mjs: Atlas connection succeeded.`
The later `Connection check finished.` message appears after success or failure;
it does not by itself show a successful connection.

## Start the server

If another server is using port 3000, stop it in its terminal:

```terminal
Ctrl+C
```

In the server terminal, start this supplied server and keep it running:

```terminal
npm run dev
```

The server connects to Atlas before accepting HTTP requests at
`http://127.0.0.1:3000`.

## Read products and create a product

Open a second terminal in the same folder. Read all products:

```terminal
node client-get.mjs "http://127.0.0.1:3000/
```
Expect status `200` and the products array. In that same client terminal, create
the product requested in the quiz:

```terminal
node client-create-product.mjs "A new product" "10.00"
```

The first argument becomes `name`. The client converts the second argument to a
number, so `10.00` may display as `10`. Expect `201 Created` and the saved product,
including its server-assigned numeric `_id`. Record the actual returned ID;
do not assume it is 6 after earlier creations.

Read the products again to confirm that the new product appears:

```terminal
node client-get.mjs "http://127.0.0.1:3000/products"
```

The browser address bar demonstrates GET. Use the supplied client for POST.
The HTTP client sends requests to Express; Express uses the MongoDB driver to
read and save documents in Atlas.

## Files in this project

- `server.mjs`: the complete Express server and MongoDB helpers.
- `check-connection.mjs`: a separate Atlas connection and ping check.
- `client-get.mjs`: GET client that accepts a complete Express URL.
- `client-create-product.mjs`: creates a product from its name and price.
- `client-update-product.mjs`: changes a product's price.
- `client-create-review.mjs`: creates a review for a product.
- `client-delete-review.mjs`: deletes a review by that review's own `_id`.
- `products.json`, `reviews.json`, `counters.json`: sample data for Atlas.
- `package.json` and `package-lock.json`: dependencies and existing run scripts.
- `student-setup.md`: connection and collection setup instructions.

The sample JSON files are starting-data references. The running server reads and
writes Atlas; it does not rewrite these files. Keep real connection credentials
private, and restore the supplied placeholders before sharing code or screenshots.
