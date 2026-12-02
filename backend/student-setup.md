# Atlas setup for the supplied commerce project

Use the complete `commerce` folder supplied for this quiz. Its server, clients,
package scripts, and MongoDB dependency are already included. The commands below
run from this folder.

## Configure the connection

Use your Atlas cluster and database user from the setup lesson. The database user
and the Atlas website login are separate. The taught database-user privilege is
**Built-in Role → Read and write to any database**.

The connection setting in both `server.mjs` and `check-connection.mjs` contains
placeholder credentials. In your private working copy, replace `<db_username>`
and `<db_password>` with your database user's credentials. If using another
cluster, replace the hostname with the hostname from **Atlas Connect → Drivers**.
Encode special characters in credential components, such as `@` as `%40`.

Keep the database selection `hcdd411_commerce` in both files. Do not put the
MongoDB connection string in an HTTP client or include credentials in a submitted
screenshot. Restore the supplied placeholders before sharing the source.

## Add the collections and sample documents

In Atlas Data Explorer, create database `hcdd411_commerce` with these collections:

| Collection | Sample source | What to paste |
|---|---|---|
| `products` | `products.json` | The `products` array, including `[` and `]` |
| `reviews` | `reviews.json` | The `reviews` array, including `[` and `]` |
| `counters` | `counters.json` | The entire array |

For each collection, choose **Add Data → Insert Document → Bulk**, paste the
matching array, and choose **Insert** once. Each array item becomes a separate
document. For products and reviews, do not paste the file's outer wrapper object.

Fresh sample data contains five product documents and three review documents.
Keep `_id`, `productId`, `price`, and `rating` numeric. Each review's `productId`
refers to a product's numeric `_id`; the review also has its own `_id`.

The `counters` collection contains two documents:

```json
[
  { "_id": "products", "nextProductId": 6 },
  { "_id": "reviews", "nextReviewId": 4 }
]
```

These starting values match products 1–5 and reviews 1–3. If your database already
contains practice records or counters, do not reinsert duplicate sample documents
or reset existing counters. The next ID must exceed every stored ID in that
collection, and previously reserved IDs must not be reused.

The server uses `findOneAndUpdate()` with `$inc` and `returnDocument: "before"` to
reserve a numeric ID. Reading and increasing the counter is one atomic operation;
the later insertion is separate. An insertion failure can leave a skipped ID.
Deleting a document does not decrease its counter.

## Install dependencies and check the connection

Install dependencies once if you have not already done so:

```terminal
npm install
```

Run the connection check:

```terminal
npm run check
```

Look for `check-connection.mjs: Atlas connection succeeded.` This check connects
and sends a ping; it does not read or change the collection documents. A successful
ping does not by itself prove that the sample collections were imported.

Then use `README.md` to start the server and run the GET and POST clients in a
second terminal.
