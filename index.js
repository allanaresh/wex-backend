const express = require("express");
const cors = require("cors");
const fs = require("fs");
const { parse } = require("csv-parse");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Read and parse CSV data
let carsData = [];
fs.createReadStream(path.join(__dirname, "data", "auto-mpg.csv"))
  .pipe(parse({ columns: true, cast: true }))
  .on("data", (data) => {
    // Convert horsepower to number (some values might be '?' in the dataset)
    data.horsepower = data.horsepower === "?" ? null : Number(data.horsepower);
    data.id = crypto.randomUUID();
    carsData.push(data);
  })
  .on("end", () => {
    console.log("CSV file successfully processed");
  });

// Data routes
app.get("/api/cars", (req, res) => {
  // Support filtering and sorting
  let result = [...carsData];
  const { sort, order, filter } = req.query;

  // Apply filters
  if (filter) {
    const filters = JSON.parse(filter);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        result = result.filter((car) =>
          String(car[key]).toLowerCase().includes(String(value).toLowerCase())
        );
      }
    });
  }

  // Apply sorting
  if (sort && order) {
    result.sort((a, b) => {
      if (order === "asc") {
        return a[sort] > b[sort] ? 1 : -1;
      }
      return a[sort] < b[sort] ? 1 : -1;
    });
  }

  res.json(result);
});

app.get("/api/cars/stats", (req, res) => {
  const stats = {
    avgMpg: carsData.reduce((acc, car) => acc + car.mpg, 0) / carsData.length,
    avgHorsepower:
      carsData.reduce((acc, car) => acc + (car.horsepower || 0), 0) /
      carsData.length,
    yearRange: {
      min: Math.min(...carsData.map((car) => car["model year"])),
      max: Math.max(...carsData.map((car) => car["model year"])),
    },
    originDistribution: carsData.reduce((acc, car) => {
      acc[car.origin] = (acc[car.origin] || 0) + 1;
      return acc;
    }, {}),
  };

  res.json(stats);
});

app.get("/api/cars/:id", (req, res) => {
  const car = carsData.find((car) => car["car name"] === req.params.id);
  if (!car) {
    return res.status(404).json({ message: "Car not found" });
  }
  res.json(car);
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
