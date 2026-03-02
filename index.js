require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");

const app = express();
const server = require("http").createServer(app);
const io = require("socket.io")(server);

/* MongoDB Connect */
mongoose.connect("mongodb+srv://siyamprodhan175:Tl5YsFUapfZrSjnN@cluster0.uh8byi7.mongodb.net/")
.then(()=> console.log("MongoDB Connected"))
.catch(err=> console.log(err));

/* Message Schema */
const messageSchema = new mongoose.Schema({
  name: String,
  message: String,
  time: {
    type: Date,
    default: Date.now
  }
});

const Message = mongoose.model("Message", messageSchema);

/* Static Folder */
app.use(express.static("public"));

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/Index.html");
});

app.use(express.static(__dirname));

const users = {};

io.on("connection", socket => {

  socket.on("new-user-joined", async (name)=>{
    users[socket.id] = name;

    // পুরনো message পাঠানো
    const messages = await Message.find().sort({ time: 1 });
    socket.emit("old-messages", messages);

    socket.broadcast.emit("user-joined", name);
  });

  socket.on("send", async (message)=>{

    const newMessage = new Message({
      name: users[socket.id],
      message: message
    });

    await newMessage.save();

    socket.broadcast.emit("receive", {
      message: message,
      name: users[socket.id]
    });
  });

  socket.on("disconnect", ()=>{
    socket.broadcast.emit("left", users[socket.id]);
    delete users[socket.id];
  });

});

const PORT = process.env.PORT || 5000;
server.listen(PORT, ()=>{
  console.log("Server running...");
});