cd frontend
npm install
npm run dev

# React frontend

The React Commerce page displays a name and price for each product in your L05 commerce database. Use two separate VS Code windows. Each window has its own project folder and terminal.

## VS Code window 1 — L05 commerce server

Choose **File → Open Folder** and open the commerce project from your MongoDB homework. Look for `server.mjs` and `package.json`. That project already has its npm settings and MongoDB connection.

If Express is already running, open <http://127.0.0.1:3000/products>. If you see the product data, leave that window running and continue to window 2.

To start the server, open **Terminal → New Terminal** in this window. Your homework folder usually has its dependencies already. Install them first only if you have a fresh copy.

```terminal
npm install
```

Check the MongoDB connection.

```terminal
npm run check
```

When the connection check succeeds, start Express and leave it running.

```terminal
npm run dev
```

Open <http://127.0.0.1:3000/products> to see the product records as JSON.

## VS Code window 2 — React Commerce

Extract **React-Commerce.zip**. In VS Code, choose **File → New Window**, then **File → Open Folder**. Select the extracted `react-commerce` folder that contains `package.json`, `index.html`, and `src`.

Choose **Terminal → New Terminal** in this window. On the first run, initialize npm with the supplied project settings and install the React and Vite packages listed in `package.json`.

```terminal
npm init -y
npm install
```

Start Vite. On later runs, this is the only React command you need.

```terminal
npm run dev
```

Open <http://127.0.0.1:5174/> to see **Commerce Products**. Leave both VS Code windows running. Vite forwards the browser’s product request to Express on port 3000. Express reads the products from MongoDB.
