import express from 'express';
import userRouter from './routes/user.routes.js';   

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(async function(req,res,next){
    const sessionId = req.headers['session-id'];
    if(sessionId)
    {
        req.sessionId = sessionId;
    }
    next();
});

app.get('/',(req,res)=>{
    res.status(200).json({message:"Welcome to authentication service"});
}
);
app.use('/user',userRouter);





app.listen(PORT,()=>{
    console.log(`server is runnnig on the port no ${PORT }`)
})