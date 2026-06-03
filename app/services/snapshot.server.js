/**
 * StoreGit Snapshot Service
 * Captures and restores Shopify store configuration
 */

import { prisma } from "../db.server";

/**
 * Create a new snapshot of the store
 * @param {Object} admin - Shopify admin GraphQL client
 * @param {string} shop - Shop domain
 * @param {string} name - Snapshot name
 * @param {string} description - Optional description
 * @param {string} type - Snapshot type (manual, auto-daily, auto-hourly)
 */
export async function createSnapshot(admin, shop, name, description = "", type = "manual") {
  try {
    // Fetch store data from Shopify
    const storeData = await fetchStoreData(admin);
    
    // Calculate file size
    const dataJson = JSON.stringify(storeData);
    const fileSize = Buffer.byteLength(dataJson, 'utf8');
    
    // Save to database
    const snapshot = await prisma.snapshot.create({
      data: {
        shop,
        name,
        description,
        dataJson,
        snapshotType: type,
        fileSize,
      },
    });
    
    return {
      success: true,
      snapshot: {
        id: snapshot.id,
        name: snapshot.name,
        createdAt: snapshot.createdAt,
        fileSize: snapshot.fileSize,
      },
    };
  } catch (error) {
    console.error("Snapshot creation failed:", error);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Fetch all important store data using Shopify GraphQL Admin API
 */
async function fetchStoreData(admin) {
  const data = {};
  
  // 1. Fetch Shop Info
  const shopResponse = await admin.graphql(`
    query {
      shop {
        id
        name
        email
        description
        currencyCode
        timezoneAbbreviation
        weightUnit
        ianaTimezone
      }
    }
  `);
  const shopData = await shopResponse.json();
  data.shop = shopData.data.shop;
  
  // 2. Fetch Themes
  const themesResponse = await admin.graphql(`
    query {
      themes(first: 20) {
        nodes {
          id
          name
          role
          createdAt
          updatedAt
        }
      }
    }
  `);
  const themesData = await themesResponse.json();
  data.themes = themesData.data.themes.nodes;
  
  // 3. Fetch Products (first 50 for MVP)
  const productsResponse = await admin.graphql(`
    query {
      products(first: 50) {
        nodes {
          id
          title
          description
          handle
          status
          vendor
          productType
          tags
          createdAt
          updatedAt
        }
      }
    }
  `);
  const productsData = await productsResponse.json();
  data.products = productsData.data.products.nodes;
  
  // 4. Fetch Metaobject Definitions
  const metaobjectDefsResponse = await admin.graphql(`
    query {
      metaobjectDefinitions(first: 20) {
        nodes {
          id
          name
          type
          description
        }
      }
    }
  `);
  const metaobjectDefsData = await metaobjectDefsResponse.json();
  data.metaobjectDefinitions = metaobjectDefsData.data.metaobjectDefinitions.nodes;
  
  // Add timestamp
  data.timestamp = new Date().toISOString();
  data.version = "1.0.0";
  
  return data;
}

/**
 * Get all snapshots for a shop
 */
export async function getSnapshots(shop, limit = 50) {
  const snapshots = await prisma.snapshot.findMany({
    where: { shop },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: {
      id: true,
      name: true,
      description: true,
      createdAt: true,
      snapshotType: true,
      fileSize: true,
    },
  });
  
  return snapshots;
}

/**
 * Get a single snapshot by ID
 */
export async function getSnapshotById(id, shop) {
  const snapshot = await prisma.snapshot.findFirst({
    where: { id, shop },
  });
  
  return snapshot;
}

/**
 * Delete a snapshot
 */
export async function deleteSnapshot(id, shop) {
  try {
    await prisma.snapshot.delete({
      where: { id, shop },
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Restore a snapshot (MVP: just return the data for now)
 */
export async function restoreSnapshot(id, shop, admin) {
  const snapshot = await getSnapshotById(id, shop);
  
  if (!snapshot) {
    return { success: false, error: "Snapshot not found" };
  }
  
  // Parse the stored data
  const storeData = JSON.parse(snapshot.dataJson);
  
  // TODO: Implement actual restore logic
  // For MVP, we'll just return the data
  return {
    success: true,
    message: "Restore functionality coming soon!",
    preview: {
      productsCount: storeData.products?.length || 0,
      themesCount: storeData.themes?.length || 0,
      timestamp: storeData.timestamp,
    },
  };
}
