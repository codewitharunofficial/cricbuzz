import express from "express";
import cors from "cors";
import Home from "./Routes/Home.ts"

const app = express();
app.use(cors());

const PORT: number = 3456;


app.use('/api/v1', Home);

app.listen(PORT, () => {
  console.log(`Server Is Running at: http://localhost:${PORT}`);
});
