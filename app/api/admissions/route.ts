import {NextRequest,NextResponse} from 'next/server';
import {createClient} from '@/lib/supabase/server';
import {clientIp,rateLimited} from '@/lib/rate-limit';
const categories=new Set(['Going to SS1','SS2 / SS3','WAEC / JAMB Retake','Secondary School Graduate']);
export async function POST(req:NextRequest){
 if(rateLimited(`admissions:${clientIp(req)}`,5,10*60*1000))return NextResponse.json({error:'Too many applications from this connection. Please wait a few minutes.'},{status:429});
 const body=await req.json().catch(()=>null);if(!body)return NextResponse.json({error:'Invalid application'},{status:400});
 const studentName=String(body.studentName||'').trim(),guardianName=String(body.guardianName||'').trim(),phone=String(body.phone||'').trim(),category=String(body.category||'').trim(),email=String(body.email||'').trim(),relationship=String(body.relationship||'').trim();
 if(studentName.length<2||studentName.length>120||guardianName.length<2||guardianName.length>120||phone.length>32||phone.replace(/\D/g,'').length<7||email.length>200||relationship.length>80||!categories.has(category))return NextResponse.json({error:'Please complete all required fields.'},{status:422});
 if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return NextResponse.json({error:'Please enter a valid email address.'},{status:422});
 const supabase=await createClient();const {data,error}=await supabase.rpc('submit_admission_application',{p_student_name:studentName,p_category:category,p_guardian_name:guardianName,p_phone:phone,p_email:email||null,p_relationship:relationship||null});
 if(error)return NextResponse.json({error:'Application could not be submitted. Please try again.'},{status:503});const result=data?.[0];if(!result)return NextResponse.json({error:'Application could not be created.'},{status:500});
 return NextResponse.json({reference:result.reference,status:result.status,submittedAt:result.submitted_at},{status:201});
}
