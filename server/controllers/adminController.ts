import { Response } from "express";
import { AuthRequest } from "../middlewares/auth.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import { Booking } from "../models/Booking.js";
import { Payment } from "../models/Payment.js";

// GET /api/admin/restaurants
export const getAllRestaurants = async (
	_req: AuthRequest,
	res: Response,
): Promise<void> => {
	try {
		const restaurants = await Restaurant.find({}).populate("owner", "name email phone").sort({ createdAt: -1 });

		res.json(restaurants)
	} catch (error : any ) {
		console.error(error);
		 res.status(400).json({message: error.message });
	}
};

// Approve or reject a restaurant profile.
// PUT /api/admin/restaurants/:id/approve
export const approveRestaurant = async (req : AuthRequest, res: Response,
): Promise<void> => {
	try {
		const { status } = req.body;

        if(!status || !["approved", "rejected", "pending"].includes(status)){
            res.status(400).json({message: "please provide a valid approval status"});
            return;
        }

		const restaurant = await Restaurant.findById(req.params.id);
        if(!restaurant){
            res.status(404).json({message: "Restaurant profile not found"});
            return;
        }

        restaurant.status = status;
        await restaurant.save();

        res.json(restaurant)
	} catch (error : any ) {
		console.error(error);
		 res.status(400).json({message: error.message });
	}
};

//get system statistics
//get /api/admin/stats
export const getAdminStats = async (
	_req: AuthRequest,
	res: Response,
): Promise<void> => {
	try {
		const [
			totalUsers,
			totalOwners,
			totalRestaurants,
			pendingRestaurants,
			approvedRestaurants,
			rejectedRestaurants,
			totalBookings,
			confirmedBookings,
			cancelledBookings,
			completedBookings,
			latestBookings,
			paidPaymentsAgg,
		] = await Promise.all([
			User.countDocuments({ role: "user" }),
			User.countDocuments({ role: "owner" }),
			Restaurant.countDocuments({}),
			Restaurant.countDocuments({ status: "pending" }),
			Restaurant.countDocuments({ status: "approved" }),
			Restaurant.countDocuments({ status: "rejected" }),
			Booking.countDocuments({}),
			Booking.countDocuments({ status: "confirmed" }),
			Booking.countDocuments({ status: "cancelled" }),
			Booking.countDocuments({ status: "completed" }),
			Booking.find({})
				.sort({ createdAt: -1 })
				.limit(10)
				.populate("user", "name email")
				.populate("restaurant", "name"),
			Payment.aggregate([
				{ $match: { status: "paid" } },
				{ $group: { _id: null, totalAmount: { $sum: "$amount" }, count: { $sum: 1 } } },
			]),
		]);

		const paidRevenue = paidPaymentsAgg[0]?.totalAmount || 0;
		const paidPaymentsCount = paidPaymentsAgg[0]?.count || 0;

		res.json({
			users: { totalUsers, totalOwners, total: totalUsers + totalOwners },
			restaurants: { total: totalRestaurants, pending: pendingRestaurants, approved: approvedRestaurants, rejected: rejectedRestaurants },
			bookings: { total: totalBookings, confirmed: confirmedBookings, cancelled: cancelledBookings, completed: completedBookings },
			payments: { paidCount: paidPaymentsCount, paidRevenuePaisa: paidRevenue, paidRevenueNpr: paidRevenue / 100 },
			latestBookings,
		});
	} catch (error: any) {
		console.error(error);
		res.status(500).json({ message: error.message || "Server error" });
	}
};
