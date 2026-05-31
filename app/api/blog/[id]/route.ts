import {prisma} from "@/lib/db"
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server"; 

type RouteContext = { params: Promise<{id: string}> }

export async function GET(request: NextRequest, ctx: RouteContext){ 

    try { 
        const {id} = await ctx.params 
        const blog = await prisma.blog.findUnique({  

            where:{id: Number(id)}
        }) 

        if (!blog) {
      return NextResponse.json(
        { success: false, error: "Blog not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: blog }, { status: 200 });
        
    } catch (error) {  

         console.log(error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch blog" },
      { status: 500 }
    );
        
    }

}  


export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    const body = await request.json();
    const { title, description } = body;

    const blog = await prisma.blog.update({
      where: { id: Number(id) },
      data: {
        ...(typeof title === "string" ? { title } : {}),
        ...(typeof description === "string" ? { description } : {}),
      },
    });

    revalidatePath(`/blog/${id}`);

    return NextResponse.json({ success: true, data: blog }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { success: false, error: "Failed to update blog " },
      { status: 500 }
    );
  }
}  

export async function DELETE(_request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;

    await prisma.blog.delete({
      where: { id: Number(id) },
    });

    revalidatePath(`/blog/${id}`);

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { success: false, error: "Failed to delete blog " },
      { status: 500 }
    );
  }
}
