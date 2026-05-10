export async function pinJSONToIPFS(payload) {
  const jwt = import.meta.env.VITE_PINATA_JWT;
  
  if (!jwt) {
    console.error("Missing VITE_PINATA_JWT in .env");
    throw new Error("IPFS configuration missing.");
  }

  try {
    const response = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${jwt}`
      },
      body: JSON.stringify({
        pinataContent: payload,
        pinataMetadata: {
          name: `WhistleChain_Report_${Date.now()}`
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Pinata error: ${errText}`);
    }

    const data = await response.json();
    return data.IpfsHash;

  } catch (error) {
    console.error("IPFS Upload Failed:", error);
    throw error;
  }
}