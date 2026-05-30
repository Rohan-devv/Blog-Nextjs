
import {prisma} from "@/lib/db"  
import { NextResponse, NextRequest } from "next/server"

export async function GET(){
    try { 
        const blogs = await prisma.blog.findMany()

        return NextResponse.json({
            success: "true",
            data: blogs
        })
        
    } catch (error) {  

        console.log(error) 
        return NextResponse.json({
            success:"false",
            data:"failed to fetch data..."
        })
        
    }
}  

export async function POST(request: NextRequest){
    try {  

        const{title, description} = await request.json() 

        if(!title || !description){ 

            return NextResponse.json({
                success:"false",
                erros:"Both fields are required.."
            })
        } 

        const blog = await prisma.blog.create({
            data: {
                title,
                description
            }
        })  

        return NextResponse.json({
            success: "true",
            data: blog,
            status: 201
        })

        
    } catch (error) { 

        console.log(error) 
        return NextResponse.json({
            success:"false",
            data:"something went wrong"
        })
        
    }
}
