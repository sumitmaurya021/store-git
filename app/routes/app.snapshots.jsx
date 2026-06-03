/**
 * StoreGit - Snapshots Dashboard
 * Main page to view and manage store snapshots
 */

import { useLoaderData, useSubmit } from "react-router";
import { authenticate } from "../shopify.server";
import {
  createSnapshot,
  getSnapshots,
  deleteSnapshot,
} from "../services/snapshot.server";
import { useState } from "react";

// Loader: Fetch all snapshots
export async function loader({ request }) {
  const { admin, session } = await authenticate.admin(request);
  
  const snapshots = await getSnapshots(session.shop);
  
  return {
    snapshots,
    shop: session.shop,
  };
}

// Action: Handle snapshot creation and deletion
export async function action({ request }) {
  const { admin, session } = await authenticate.admin(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  
  if (intent === "create") {
    const name = formData.get("name");
    const description = formData.get("description") || "";
    
    const result = await createSnapshot(
      admin,
      session.shop,
      name,
      description,
      "manual"
    );
    
    return result;
  }
  
  if (intent === "delete") {
    const id = formData.get("id");
    const result = await deleteSnapshot(id, session.shop);
    return result;
  }
  
  return { success: false, error: "Invalid intent" };
}

export default function SnapshotsPage() {
  const { snapshots, shop } = useLoaderData();
  const submit = useSubmit();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [snapshotName, setSnapshotName] = useState("");
  const [snapshotDescription, setSnapshotDescription] = useState("");
  
  const handleCreateSnapshot = (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append("intent", "create");
    formData.append("name", snapshotName);
    formData.append("description", snapshotDescription);
    submit(formData, { method: "post" });
    
    // Reset form
    setSnapshotName("");
    setSnapshotDescription("");
    setShowCreateModal(false);
  };
  
  const handleDeleteSnapshot = (id) => {
    if (confirm("Are you sure you want to delete this snapshot?")) {
      const formData = new FormData();
      formData.append("intent", "delete");
      formData.append("id", id);
      submit(formData, { method: "post" });
    }
  };
  
  const formatFileSize = (bytes) => {
    if (!bytes) return "N/A";
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(2)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
  };
  
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  
  return (
    <div style={{ padding: "20px", fontFamily: "Inter, sans-serif" }}>
      {/* Header */}
      <div style={{ 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center",
        marginBottom: "30px"
      }}>
        <div>
          <h1 style={{ fontSize: "32px", fontWeight: "600", margin: "0" }}>
            📦 StoreGit Snapshots
          </h1>
          <p style={{ color: "#666", marginTop: "8px" }}>
            Store: <strong>{shop}</strong>
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          style={{
            background: "#5C6AC4",
            color: "white",
            border: "none",
            padding: "12px 24px",
            borderRadius: "6px",
            fontSize: "14px",
            fontWeight: "500",
            cursor: "pointer",
          }}
        >
          + Create Snapshot
        </button>
      </div>
      
      {/* Create Modal */}
      {showCreateModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 1000,
        }}>
          <div style={{
            background: "white",
            padding: "30px",
            borderRadius: "8px",
            width: "500px",
            maxWidth: "90%",
          }}>
            <h2 style={{ marginTop: 0 }}>Create New Snapshot</h2>
            <form onSubmit={handleCreateSnapshot}>
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>
                  Snapshot Name *
                </label>
                <input
                  type="text"
                  value={snapshotName}
                  onChange={(e) => setSnapshotName(e.target.value)}
                  placeholder="e.g., Pre-Black Friday Backup"
                  required
                  style={{
                    width: "100%",
                    padding: "10px",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    fontSize: "14px",
                  }}
                />
              </div>
              
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", marginBottom: "8px", fontWeight: "500" }}>
                  Description (Optional)
                </label>
                <textarea
                  value={snapshotDescription}
                  onChange={(e) => setSnapshotDescription(e.target.value)}
                  placeholder="e.g., Backup before major sale updates"
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "10px",
                    border: "1px solid #ccc",
                    borderRadius: "4px",
                    fontSize: "14px",
                    fontFamily: "inherit",
                  }}
                />
              </div>
              
              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  style={{
                    padding: "10px 20px",
                    border: "1px solid #ccc",
                    background: "white",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    background: "#5C6AC4",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  Create Snapshot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      {/* Snapshots List */}
      {snapshots.length === 0 ? (
        <div style={{
          textAlign: "center",
          padding: "60px 20px",
          background: "#f9f9f9",
          borderRadius: "8px",
        }}>
          <div style={{ fontSize: "48px", marginBottom: "20px" }}>📸</div>
          <h2 style={{ color: "#666" }}>No snapshots yet</h2>
          <p style={{ color: "#999" }}>
            Create your first snapshot to start tracking your store changes
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
          {snapshots.map((snapshot) => (
            <div
              key={snapshot.id}
              style={{
                border: "1px solid #e1e1e1",
                borderRadius: "8px",
                padding: "20px",
                background: "white",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: "0 0 8px 0", fontSize: "18px" }}>
                  {snapshot.name}
                </h3>
                {snapshot.description && (
                  <p style={{ margin: "0 0 12px 0", color: "#666", fontSize: "14px" }}>
                    {snapshot.description}
                  </p>
                )}
                <div style={{ display: "flex", gap: "20px", fontSize: "13px", color: "#999" }}>
                  <span>🕐 {formatDate(snapshot.createdAt)}</span>
                  <span>💾 {formatFileSize(snapshot.fileSize)}</span>
                  <span>
                    {snapshot.snapshotType === "manual" ? "📌 Manual" : "⚡ Auto"}
                  </span>
                </div>
              </div>
              
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => alert("Restore coming soon!")}
                  style={{
                    padding: "8px 16px",
                    background: "#00A67E",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  Restore
                </button>
                <button
                  onClick={() => handleDeleteSnapshot(snapshot.id)}
                  style={{
                    padding: "8px 16px",
                    background: "#DE3618",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "13px",
                  }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
