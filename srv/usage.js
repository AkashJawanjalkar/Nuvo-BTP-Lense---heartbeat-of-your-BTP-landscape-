import { getAccessToken } from '../srv/auth.js';
import dotenv from 'dotenv';
dotenv.config();

export async function usages(fromDate, toDate) {
  try {
    const sapApiUrl = process.env.SAP_USAGE_API_URL;
    if (!sapApiUrl) throw new Error('SAP Usage API URL is not configured');

    const token = await getAccessToken();
    if (!token) throw new Error('Failed to fetch access token');

    const url = `${sapApiUrl}?fromDate=${fromDate}&toDate=${toDate}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`SAP API returned ${response.status}: ${err}`);
    }

    return await response.json();

  } catch (error) {
    console.error("Usage API Error:", error);
    throw error;
  }
}
