import express from 'express';
import {Supplier} from '../models/supplier.model.js';
import mongoose from 'mongoose';
import {Product} from '../models/product.model.js'


export const fetchSuppliers=async (req,res)=>{
    try{

        const zoneid=req.query.zoneid;
        const categoryid=req.query.categoryid;
        
        let suppliers=await Supplier.aggregate([

            {
                $match:{
                    zoneid:new mongoose.Types.ObjectId(zoneid),
                    categoryid:new mongoose.Types.ObjectId(categoryid)
                }
            },
            {
                $lookup:{
                    from:'products',
                    localField:'_id',
                    foreignField:'supplierids',
                    as:'products'
                }
            }



        ]);

        suppliers=suppliers.map((eachsupplier)=>{
            eachsupplier.id=eachsupplier._id;
            delete eachsupplier._id;

            eachsupplier.products=eachsupplier.products.map(eachproduct=>{
                eachproduct.id=eachproduct.id;
                delete eachproduct._id;
                return eachproduct;
            })

            return eachsupplier;
        })
        res.status(200);
        res.json(suppliers);
    }
    catch(error){
        res.status(500);
        res.json({message:error.message});
    }
}


export const fetchSupplierByZoneid=async (req,res)=>{
    try{
        let zoneid=req.query.zoneid;
        let supplier=await Supplier.find({zoneid:zoneid});
        res.status(201);
        res.json(supplier);
    }
    catch(error)
    {
        res.status(500);
        res.json({message:error.message})
    }
}

export const updateSupplier=async(req,res)=>{
    try{
        let supplierid=req.params.supplierid;
        let data=req.body;
        const result=await Supplier.updateOne({_id:supplierid},data);
        res.status(204);
        res.json({message:'Successfully updated supplier details'});
    }
    catch(error)
    {
        res.status(500);
        res.json({message:error.message});
    }
}

export const deleteSupplier=async (req,res)=>{
    try{
        let supplierid=req.params.supplierid;
        let result=await Supplier.deleteOne({_id:supplierid});
        res.status(204);
        res.json({message:'Successfully deleted supplier'});
    }
    catch(error)
    {
        res.status(500);
        res.json({message:error.message});
    }
}


export const addSupplier=async (req,res)=>{
    try{
        let data=req.body;
        await Supplier.insertOne(data);
        res.status(201);
        let addedData=await Supplier.findOne({name:data.name,email:data.email,zoneid:data.zoneid,categoryid:data.categoryid});
        

        data=addedData;
        res.json(data);
    }
    catch(error){
          res.status(500);
        res.json({message:error.message});
    }
}


export const fetchSupplierById=async (req,res)=>{
    try{
        let supplierid=req.params.supplierid;
        let supplier=await Supplier.findById(supplierid);
        supplier.id=supplier._id;
        delete supplier._id;
        res.status(201);
        res.json(supplier);
    }
     catch(error){
          res.status(500);
        res.json({message:error.message});
    }
}

export const updateSupplierRating=async (req,res)=>{
    try{
        let supplierid=req.params.supplierid;
        let data=req.body;
        let rating=data.rating;
        let performance="";
        if(Math.round(rating)==1)performance='Poor'
        else if(Math.round(rating)==2)performance='Average';
        else if(Math.round(rating)==3)performance='Good';
        else if(Math.round(rating)==4)performance='Very Good';
        else performance='Excellent';

        let modifiedData={
            rating,
            performance
        }


        await Supplier.findByIdAndUpdate(supplierid,modifiedData);
        res.status(202);
        res.json({message:'Successfully updated rating'});
    }
     catch(error){
          res.status(500);
        res.json({message:error.message});
    }
}


export const fetchOptimalSupplierList=async (req,res)=>{
    try{
        let productid=req.query.productid;
        let wholeData=await Product.aggregate([
            {
                $match:{
                    "_id":new mongoose.Types.ObjectId(productid)
                }
            },
            {
                $lookup:{
                    from:'suppliers',
                    localField:'supplierids',
                    foreignField:'_id',
                    as:'suppliers'

                }
            },
            {
                $project:{
                    "suppliers":1,
                    "_id":0
                }
            },{
                $sort:{
                    "suppliers.rating":-1
                }
            }


        ]);
        let supplierData=wholeData[0];

        let {suppliers:supplierArray}=supplierData;


        supplierArray=supplierArray.map((supplier)=>{
            supplier.id=supplier._id;
            delete supplier._id;
            return supplier;
        })
        
        res.status(201);
        res.json(supplierArray);



    }
    catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}



export const fetchProductsByIds=async (req,res)=>{
    try{
        let ids=req.query.ids;
        let products=[];
        for(let id of ids)
        {
            let product=await Product.findById(id);
            product.id=product._id;
            delete  product._id;
            products.push(product);
        }
       
        res.status(200);
        res.json(products);
    }  
     catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}


export const mapSuppliersWithProduct=async (req,res)=>{
    try{
        let productid=req.query.productid;
        let supplierids=req.query.supplierids;
        


        await Product.findByIdAndUpdate(productid,{
            
         $addToSet:{
            'supplierids':{
        $each:
            supplierids
    }
         }
        });


            await Supplier.updateMany({_id:{$in:supplierids}},{
                $addToSet:{
                    'productids':productid
                }
            })
        



        res.status(203);
        res.json({message:'Successfully updated suppliers for product'});

    }
      catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}

export const unMapSuppliersWithProduct=async (req,res)=>{
    try{
        let productid=req.query.productid;
        let supplierids=req.query.supplierids;
        


        await Product.findByIdAndUpdate(productid,{
            
         $pullAll:{
            'supplierids':supplierids
         }
        });


     
            await Supplier.updateMany({_id:{$in:supplierids}},{
                $pull:{
                    'productids':productid
                }
            })
        



        res.status(203);
        res.json({message:'Successfully updated suppliers for product'});

    }
      catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}



export const removeProductFromSuppliers=async (req,res)=>{
    try{
        let productid=req.body.productid;
        let supplierids=req.body.supplierids;

        await Supplier.updateMany({_id:{$in:supplierids}},{
            $pull:{
                'productids':productid
            }
        })

        res.status(202);
        res.json({message:'Successfully removed product id from suppliers'});
    }
      catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}


export const removeSupplierFromProducts=async (req,res)=>{
    try{
        let productids=req.body.productids;
        let supplierid=req.body.supplierid;

        await Product.updateMany({_id:{$in:productids}},{
            $pull:{
                'supplierids':supplierid
            }
        })

        res.status(202);
        res.json({message:'Successfully removed product id from suppliers'});
    }
      catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}

export const fetchProductsUsingSupplierId=async (req,res)=>{
    try{
        let supplierid=req.query.supplierid;
        let products=await Product.find({supplierids:supplierid});
        products=products.map((product)=>{
            product.id=product._id;
            delete product._id;
            return product;
        })
        res.status(200);
        res.json(products)
    }
     catch(error)
    {
         res.status(500);
        res.json({message:error.message});
    }
}

export const fetchSupplierByContact=async (req,res)=>{
    try{
        let contact=req.query.contact;
        let result=await Supplier.find({contact:contact});
        res.status(200);
        res.json(result);
    }
    catch(error)
    {
        res.status(500);
        res.json([0]);
    }
}


const formatSupplier = (s) => ({
  id: s._id.toString(),
  name: s.name,
  contact: s.contact,
  address: s.address,
  performance: s.performance,
  email: s.email,
  zoneid: s.zoneid?.toString() || null,
  categoryid: s.categoryid?.toString() || null,
  active: s.active,
  rating: s.rating,
  productids: (s.productids || []).map((id) => id.toString()),
});

export const getAllSuppliersTicket = async (req, res) => {
  try {
    const suppliers = await Supplier.find();
    res.status(200).json(suppliers.map(formatSupplier));
  } catch (error) {
    console.error("getAllSuppliers error:", error);
    res.status(500).json({ message: "Error fetching suppliers" });
  }
};

export const getSupplierByIdTicket = async (req, res) => {
  try {
    const supplier = await Supplier.findById(req.params.id);
    if (!supplier) return res.status(404).json({ message: "Supplier not found" });
    res.status(200).json(formatSupplier(supplier));
  } catch (error) {
    console.error("getSupplierById error:", error);
    res.status(500).json({ message: "Error fetching supplier" });
  }
};
