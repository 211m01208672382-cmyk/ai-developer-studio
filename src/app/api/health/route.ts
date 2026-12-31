import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
export async function GET(){return NextResponse.json({status:"ok",service:"ai-developer-studio-web",version:"0.1.0",phase:"foundation",aiEngine:"not_configured",approvalRequired:true,timestamp:new Date().toISOString()});}
