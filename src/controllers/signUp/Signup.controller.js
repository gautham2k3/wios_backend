import User from "../../models/user.model.js";
import RegistrationToken from "../../models/registrationToken.model.js";
import bcrypt from "bcrypt";

const Signup = async (req, res) => {
  try {
    const { name, email, password, token } = req.body;

    const normalizedEmail = email.toLowerCase().trim();


    const userExist = await User.findOne({ email: normalizedEmail });
    if (userExist) {
      return res.status(400).send({ msg: "Email already exists" });
    }


    const tokenDoc = await RegistrationToken.findOne({
      email: normalizedEmail,
    });
    const isTokenValid =
      tokenDoc && (await bcrypt.compare(token, tokenDoc.token));
    console.log("tokenDoc:", tokenDoc);
    console.log("isTokenValid:", isTokenValid);
    if (!isTokenValid) {
      return res.status(400).send({ msg: "Invalid email or expired signup token" });
    }


    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role: "staff",
    });


    await RegistrationToken.deleteOne({ _id: tokenDoc._id });

    res.status(201).send({ msg: "New user created" });
  } catch (err) {
    console.log(err);
    res.status(500).send({ msg: "Server error" });
  }
};

export default Signup;
