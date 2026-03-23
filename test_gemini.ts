import 'dotenv/config';
import { predictDiseases } from './src/lib/gemini';

async function test() {
  try {
    const prediction = await predictDiseases("45 year old male, chest pain, sweating, jaw pain");
    console.log("SUCCESS");
    console.log(JSON.stringify(prediction, null, 2));
  } catch (err) {
    console.error("FAILED FAILED FAILED");
    console.error(err);
  }
}

test();
