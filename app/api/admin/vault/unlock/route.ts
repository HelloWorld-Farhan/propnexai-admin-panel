import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { MongoClient } from "mongodb";

const JWT_SECRET = process.env.JWT_SECRET || "propnex_secret_jwt_key_2026_key";
const MONGO_URI = process.env.DATABASE_URL || "mongodb://localhost:27017/propnex";

let cachedClient: MongoClient | null = null;
async function getDb() {
  if (!cachedClient) {
    cachedClient = new MongoClient(MONGO_URI);
    await cachedClient.connect();
  }
  return cachedClient.db();
}

const COLLECTIONS_CONFIG = [
  { key: "users", col: "User", limit: 100 },
  { key: "otpLogs", col: "OtpLog", limit: 300 },
  { key: "callLogs", col: "CallLog", limit: 300 },
  { key: "leads", col: "Lead", limit: 300 },
  { key: "companies", col: "Company", limit: 100 },
  { key: "companyMembers", col: "CompanyMember", limit: 100 },
  { key: "phoneNumbers", col: "PhoneNumber", limit: 100 },
  { key: "creditBalances", col: "CreditBalance", limit: 100 },
  { key: "creditUsages", col: "CreditUsage", limit: 300 },
  { key: "systemEvents", col: "SystemEvent", limit: 300 },
  { key: "billingHistory", col: "BillingHistory", limit: 100 },
  { key: "supportRequests", col: "SupportRequest", limit: 100 },
  { key: "pendingApprovals", col: "PendingApproval", limit: 100 },
  { key: "pipelineStages", col: "LeadPipelineStage", limit: 100 },
  { key: "jobApplications", col: "JobApplication", limit: 100 },
  { key: "notifications", col: "Notification", limit: 100 },
  { key: "setupConfigs", col: "CompanySetupConfig", limit: 100 },
  { key: "agentLibrary", col: "AgentLibraryEntry", limit: 100 },
  { key: "jobPostings", col: "JobPosting", limit: 100 },
  { key: "formSubmissions", col: "FormSubmission", limit: 100 },
  { key: "whiteLabelDomains", col: "WhiteLabelDomain", limit: 100 },
];

export async function POST(req: NextRequest) {
  try {
    const { vaultToken, answer, isInitial } = await req.json();

    if (!vaultToken || !answer) {
      return NextResponse.json({ message: "Token and answer are required" }, { status: 400 });
    }

    let decoded: any;
    try {
      decoded = jwt.verify(vaultToken, JWT_SECRET);
    } catch (e) {
      return NextResponse.json({ message: "Session expired or invalid. Please try again." }, { status: 401 });
    }

    if (decoded.expectedAnswer !== answer.trim()) {
      return NextResponse.json({ message: "Incorrect OTP answer" }, { status: 401 });
    }

    const db = await getDb();

    const data: Record<string, any[]> = {};
    const counts: Record<string, number> = {};

    await Promise.all(
      COLLECTIONS_CONFIG.map(async ({ key, col, limit }) => {
        try {
          const collection = db.collection(col);
          const [total, docs] = await Promise.all([
            collection.countDocuments(),
            collection.find({}).sort({ _id: -1 }).limit(limit).toArray()
          ]);
          counts[key] = total;
          data[key] = docs.map((doc: any) => {
            const copy = { ...doc };
            if (copy._id) {
              copy.id = copy._id.toString();
              delete copy._id;
            }
            return copy;
          });
        } catch (colErr) {
          counts[key] = 0;
          data[key] = [];
        }
      })
    );

    // Keep backwards compatibility keys
    data.infraCosts = data.billingHistory || [];
    counts.infraCosts = counts.billingHistory || 0;
    data.campaigns = data.callLogs || [];
    counts.campaigns = counts.callLogs || 0;

    // Log the vault access only on initial unlock, not on every polling refresh
    if (isInitial) {
      try {
        await db.collection("SystemEvent").insertOne({
          type: "VAULT_OPEN",
          title: "Database Vault Unlocked",
          message: "An admin successfully bypassed the vault security and accessed the global raw database.",
          payload: { action: "VAULT_ACCESS", collections: Object.keys(data).length, users: counts.users || 0 },
          createdAt: new Date()
        });
      } catch (e) {
        console.error("Failed to log vault access", e);
      }
    }

    return NextResponse.json({ 
      data,
      counts
    });
  } catch (err: any) {
    console.error("POST /api/admin/vault/unlock failed:", err);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

