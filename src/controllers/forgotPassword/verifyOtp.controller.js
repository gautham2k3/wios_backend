import Otp from "../../models/otp.model.js";
import jwt from "jsonwebtoken"
const verifyOtp  = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).send({ msg: "email and otp are required" });
        }

        const otpDoc = await Otp.findOne({ email });

        if (!otpDoc) {
            return res.status(400).send({ msg: "otp expired or invalid" });
        }


        const ageInMs = Date.now() - otpDoc.issuedAt.getTime();
        if (ageInMs > 5 * 60 * 1000) {
            await Otp.deleteOne({ email });
            return res.status(400).send({ msg: "otp expired" });
        }


        if (otp.toString() !== otpDoc.otp) {
            return res.status(400).send({ validated: false });
        }


        const resetToken = jwt.sign(
            { email, purpose: "password-reset" },
            process.env.mySecretKey,
            { expiresIn: "10m" }
        );


        await Otp.deleteOne({ email });

        res.status(200).send({ validated: true, resetToken });
    } catch (err) {
        console.error(err);
        res.status(500).send({ msg: "server error" });
    }
}

export default verifyOtp
