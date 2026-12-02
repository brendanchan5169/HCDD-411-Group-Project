// Identify the Atlas server and database user's credentials.
import "dotenv/config";

// Import Express to create the HTTP server and register its routes.
import express from "express";

// Import the official driver so this server can communicate with MongoDB.
import { MongoClient } from "mongodb";
const uri = process.env.MONGODB_URI;

// Create one MongoDB client for this Express server to reuse.
const client = new MongoClient(uri);

// Select the database containing our collections; this does not insert data.
const database = client.db("hcdd411_commerce");

// Receive the product object passed by the POST /products route.
// async returns a Promise that resolves with the saved product.
async function createProduct(product) {
  // Find the products counter and increase nextProductId by 1 in one operation.
  // await waits for findOneAndUpdate(); simultaneous requests reserve different IDs.
  const counter = await database.collection("counters").findOneAndUpdate(
    { _id: "products" },
    { $inc: { nextProductId: 1 } },
    { returnDocument: "before" }
  );

  // null means the counter is missing. Reject the helper's Promise;
  // the route's .catch() reports the failure instead of sending 201.
  if (!counter) {
    throw new Error("The products counter has not been created.");
  }

  // The returned document holds the next ID before the increase.
  // Assign that reserved number to this product's _id.
  product._id = counter.nextProductId;

  // insertOne() returns a Promise; await waits until Atlas saves this product.
  await database.collection("products").insertOne(product);
  console.log("Created product in Atlas:", product._id);

  // Give the calling route the saved product, including its assigned numeric _id.
  return product;
}

// Change one product's price. async returns a Promise for read-change-write.
async function updateProduct(id, changes) {
  // findOne() returns a Promise for one product, or null if no ID matches.
  // Match the numeric _id; keep it in the returned document.
  const product = await database.collection("products").findOne(
    { _id: id }
  );

  // Stop without writing if the product does not exist.
  if (!product) {
    return undefined;
  }

  // Change only the price; keep the existing product name and _id.
  product.price = changes.price;

  // updateOne() returns a Promise; $set saves only the changed price.
  // Wait for the save before the route sends a success response.
  await database.collection("products").updateOne(
    { _id: id },
    { $set: { price: product.price } }
  );
  console.log("Updated product price in Atlas:", product._id);

  // Resolve the Promise with the updated product.
  return product;
}

// Receive the review object passed by POST /reviews.
// async returns a Promise for checking the product and saving the review.
async function createReview(review) {
  // Match review.productId to the product's numeric _id.
  // await waits for the product, or null if that product does not exist.
  const product = await database.collection("products").findOne(
    { _id: review.productId }
  );

  // Stop before changing reviews when the product does not exist.
  if (!product) {
    return undefined;
  }

  // Find the reviews counter and increase nextReviewId by 1 in one operation.
  // await waits for findOneAndUpdate(); simultaneous requests reserve different IDs.
  const counter = await database.collection("counters").findOneAndUpdate(
    { _id: "reviews" },
    { $inc: { nextReviewId: 1 } },
    { returnDocument: "before" }
  );

  // null means the counter is missing. Reject the helper's Promise;
  // the route's .catch() reports the failure instead of sending 201.
  if (!counter) {
    throw new Error("The reviews counter has not been created.");
  }

  // The returned document holds the next ID before the increase.
  // Assign that reserved number to this review's _id.
  review._id = counter.nextReviewId;

  // insertOne() returns a Promise; await the save before reporting success.
  // Creating a review leaves the products collection unchanged.
  await database.collection("reviews").insertOne(review);
  console.log("Created review in Atlas:", review._id);

  // Resolve the Promise with the saved review for the route's response.
  return review;
}

// Delete one review. async returns a Promise for read-remove-write.
async function deleteReview(id) {
  // findOne() returns a Promise for the review identified by its own numeric _id.
  const review = await database.collection("reviews").findOne(
    { _id: id }
  );

  // Stop without writing when the requested review does not exist.
  if (!review) {
    return undefined;
  }

  // deleteOne() returns a Promise; await waits until Atlas removes this review.
  // Leave nextReviewId unchanged so a later request does not reuse this ID.
  await database.collection("reviews").deleteOne({ _id: id });
  console.log("Deleted review from Atlas:", review._id);

  // Return the removed review so the route knows deletion succeeded.
  return review;
}

// Create the Express application.
const app = express();

// Parse incoming JSON text into request.body before the routes run.
app.use(express.json());

// GET /products reads and returns every product in the catalog.
app.get("/products", (request, response) => {
  // find({}) selects all products, including their numeric _id.
  // toArray() returns a Promise for the products array.
  database.collection("products")
    .find({})
    .toArray()
    .then((products) => {
      // .then() receives the products array after the read succeeds.
      // 200 means success; send the products array as JSON.
      response.status(200);
      response.json(products);
    })
    .catch((error) => {
      // .catch() handles a failed database read.
      console.error("Could not read products in Atlas:", error.message);

      // 500 means an internal server error; send a JSON error response.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// POST /products creates a product using the JSON body sent by the client.
app.post("/products", (request, response) => {
  // express.json() supplies request.body; use an empty object if no body arrived.
  const input = request.body || {};

  // Require a string containing at least one non-space character.
  if (typeof input.name !== "string" || !input.name.trim()) {
    // 400 means invalid client input; explain the missing or invalid name.
    response.status(400);
    response.json({ error: "Name must be nonblank text." });
    // Stop here instead of passing invalid data to the helper.
    return;
  }

  // Number.isFinite() accepts a finite number, not text, null, or NaN.
  // A product's price must also be greater than zero.
  if (!Number.isFinite(input.price) || input.price <= 0) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Price must be a positive number." });
    // Stop before reading or writing products in Atlas.
    return;
  }

  // Keep the two accepted fields; the helper assigns the ID on the server.
  const product = {
    name: input.name,
    price: input.price,
  };

  // Pass this object into the helper's product parameter.
  createProduct(product)
    .then((createdProduct) => {
      // The helper resolved only after saving the product in Atlas.
      // 201 means a resource was created; return the product with its ID.
      response.status(201);
      response.json(createdProduct);
    })
    .catch((error) => {
      // A database read or write failure rejects the helper's Promise.
      console.error("Could not create product in Atlas:", error.message);

      // 500 means an internal server error; do not report creation as successful.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// PATCH /products/:id changes the price of the product named in the URL.
app.patch("/products/:id", (request, response) => {
  // :id names request.params.id; /products/4 supplies the text "4".
  // Convert it to a number so the helper can match the stored numeric _id.
  const id = Number(request.params.id);

  // Number.isInteger() rejects fractional IDs; IDs must also be positive.
  if (!Number.isInteger(id) || id < 1) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Product id must be a positive integer." });
    // Stop before reading the catalog.
    return;
  }

  // Get the price change from the parsed JSON request body.
  const changes = request.body || {};

  // Require a finite, positive number for the new price.
  if (!Number.isFinite(changes.price) || changes.price <= 0) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Price must be a positive number." });
    // Stop before calling the helper with an invalid price.
    return;
  }

  // Pass the numeric ID and requested change into the Promise-returning helper.
  updateProduct(id, changes)
    .then((updatedProduct) => {
      // undefined means the helper did not locate this product.
      if (!updatedProduct) {
        // 404 means the requested record was not found.
        response.status(404);
        response.json({ error: "Product not found." });
        // Stop this callback to avoid sending a second response below.
        return;
      }

      // The write succeeded: 200 means success, and JSON contains the new price.
      response.status(200);
      response.json(updatedProduct);
    })
    .catch((error) => {
      // .catch() handles a database read or write failure.
      console.error("Could not update product in Atlas:", error.message);

      // 500 means an internal server error.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// POST /reviews creates a review for an existing product.
app.post("/reviews", (request, response) => {
  // The client sends productId, rating, and text in its JSON body.
  const input = request.body || {};

  // The body must contain a numeric, positive integer product ID.
  if (!Number.isInteger(input.productId) || input.productId < 1) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Product id must be a positive integer." });
    // Stop before checking the database.
    return;
  }

  // Accept whole-number ratings from 1 through 5.
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Rating must be an integer from 1 to 5." });
    // Stop instead of saving an invalid rating.
    return;
  }

  // Require review text that contains at least one non-space character.
  if (typeof input.text !== "string" || !input.text.trim()) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Review text must be nonblank text." });
    // Stop before creating a blank review.
    return;
  }

  // Select the accepted fields; the server will assign the review's own ID.
  const review = {
    productId: input.productId,
    rating: input.rating,
    text: input.text,
  };

  // The helper checks the product, then saves the review in Atlas.
  createReview(review)
    .then((createdReview) => {
      // undefined means the helper could not find the product being reviewed.
      if (!createdReview) {
        // 404 means that product was not found.
        response.status(404);
        response.json({ error: "Product not found." });
        // Stop this callback before the success response below.
        return;
      }

      // The write succeeded: 201 means a new review was created.
      response.status(201);
      response.json(createdReview);
    })
    .catch((error) => {
      // A failed product lookup, counter update, or review insert rejects the Promise.
      console.error("Could not create review in Atlas:", error.message);

      // 500 means an internal server error.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// GET /reviews?productId=1 returns every review for the specified product.
app.get("/reviews", (request, response) => {
  // ?productId=1 supplies request.query.productId as text.
  // Convert it to a number before comparing it with stored product IDs.
  const productId = Number(request.query.productId);

  // A missing query value becomes NaN; reject it and other invalid IDs.
  if (!Number.isInteger(productId) || productId < 1) {
    // 400 means missing or invalid client input.
    response.status(400);
    response.json({ error: "Supply productId as a positive integer." });
    // Stop before reading reviews in Atlas.
    return;
  }

  // find() selects the same productId matches as the earlier array filter.
  // toArray() returns a Promise for the array, including each numeric _id.
  database.collection("reviews")
    .find({ productId: productId })
    .toArray()
    .then((reviews) => {
      // .then() receives the matching array, including an empty array.

      // 200 means the read succeeded, including when the matching array is empty.
      response.status(200);
      response.json(reviews);
    })
    .catch((error) => {
      // .catch() handles a failed database read.
      console.error("Could not read reviews in Atlas:", error.message);

      // 500 means an internal server error.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// DELETE /reviews/:id removes a review by its own ID.
app.delete("/reviews/:id", (request, response) => {
  // Convert the named URL parameter from text into a numeric review ID.
  const id = Number(request.params.id);

  // Reject IDs that are not positive integers.
  if (!Number.isInteger(id) || id < 1) {
    // 400 means invalid client input.
    response.status(400);
    response.json({ error: "Review id must be a positive integer." });
    // Stop before reading or writing reviews in Atlas.
    return;
  }

  // The helper's Promise resolves after Atlas removes the review.
  deleteReview(id)
    .then((deletedReview) => {
      // undefined means the helper did not find this review.
      if (!deletedReview) {
        // 404 means the requested review was not found.
        response.status(404);
        response.json({ error: "Review not found." });
        // Stop this callback before it can send a success response.
        return;
      }

      // 204 means success without a response body.
      response.status(204);
      // Finish the response without sending JSON.
      response.end();
    })
    .catch((error) => {
      // .catch() handles a database read or delete failure.
      console.error("Could not delete review from Atlas:", error.message);

      // 500 means an internal server error.
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// GET /products/price-above-10 returns products that cost more than $10.
app.get("/products/price-above-10", (request, response) => {
  database.collection("products")
    .find({ price: { $gt: 10 } })
    .project({ _id: 1, name: 1, price: 1 })
    .toArray() 
    .then((products) => {
      response.status(200);
      response.json(products);
    })
    .catch((error) => {
      console.error("Could not read products:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// GET /products/highly_rated returns names of products with 2+ reviews.
app.get("/products/highly_rated", (request, response) => {
  database.collection("products")
    .aggregate([
      {$lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "productId",
          as: "reviews"
        }},
      {$match: {
        $expr: { 
          $gte: [{ $size: "$reviews" }, 2]
        }
        }},
      {$project: {
          _id: 0,
          name: 1
        }}
    ])
    .toArray()
    .then((products) => {
      response.status(200);
      response.json(products.map((product) => product.name));
    })
    .catch((error) => {
      console.error("Could not read reviewed products:", error.message);
      response.status(500);
      response.json({ error: "Internal Server Error" });
    });
});

// Keep this fallback after the supported routes.
app.use((request, response) => {
  // 404 means no route matched the HTTP method and URL path.
  response.status(404);
  response.json({ error: "Route not found." });
});

// Express uses four parameters to recognize an error-handling callback.
// This handles invalid incoming JSON before a route can read request.body.
app.use((error, request, response, next) => {
  // A malformed JSON request body is invalid client input, not a database failure.
  if (error.status === 400) {
    response.status(400);
    response.json({ error: "Request body must contain valid JSON." });
    // Stop so this request does not also receive the 500 response below.
    return;
  }

  // Report other unexpected Express failures with 500 and a JSON error.
  console.error("Express request failed:", error.message);
  response.status(500);
  response.json({ error: "Internal Server Error" });
});

// connect() returns a Promise; start Express only after Atlas accepts the connection.
client.connect()
  .then(() => {
    // app.listen() starts accepting local HTTP requests on port 3000.
    app.listen(3000, "127.0.0.1", () => {
      // This callback runs once the server is ready for requests.
      console.log("Product and review server running at http://127.0.0.1:3000");
    });
  })
  .catch((error) => {
    // A connection failure reaches .catch(); do not start a server that cannot save.
    // Report the error type without displaying the private connection string.
    console.error("server.mjs: Atlas connection failed (" + error.name + ").");
    process.exitCode = 1;
  });
