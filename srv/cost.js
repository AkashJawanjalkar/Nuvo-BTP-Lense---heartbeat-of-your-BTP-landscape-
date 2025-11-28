import { getAccessToken } from '../srv/auth.js';
import dotenv from 'dotenv';
dotenv.config();

export async function constData() {
  try {
    const sapApiUrl = process.env.SAP_COST_API_URL;

    if (!sapApiUrl) {
      throw new Error('SAP Cost API URL is not configured');
    }

    const token = await getAccessToken();
    if (!token) {
      throw new Error('Failed to fetch access token');
    }

    const url = `${sapApiUrl}?$format=json`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `SAP API returned ${response.status}: ${response.statusText} - ${errorText}`
      );
    }

    const data = await response.json();
   
    return data;

  } catch (err) {
    console.error("Error in ConstData():", err.message);
    throw err;
  }
}