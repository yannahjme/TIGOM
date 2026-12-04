import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    name: "Maria Santos",
    email: "maria.santos@pup.edu.ph",
    currency: "PHP",
  });
  const [stats, setStats] = useState({
    totalExpenses: 3935,
    totalBalance: 365,
  });
  const [isDemo, setIsDemo] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("user");
    const parsed = saved ? JSON.parse(saved) : null;
    const userId = parsed?.user_id || parsed?.id;

    if (!userId) return;

    fetch(`http://localhost:3001/api/profile/${userId}`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setUser({
          name: data.user.full_name || data.user.fullname,
          email: data.user.email,
          currency: data.user.currency || "PHP",
        });
        setStats({
          totalExpenses: data.stats?.totalExpenses ?? 0,
          totalBalance: data.stats?.totalBalance ?? 0,
        });
        setIsDemo(false);
      })
      .catch(() => {
        // Keep demo fallback if backend is unreachable
      });
  }, []);

  const initials = (user.name || "U")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("user");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gray-100 p-10">
      <div className="max-w-6xl mx-auto">
        {isDemo && (
          <div className="bg-yellow-100 border border-yellow-300 p-4 rounded-lg flex justify-between items-center">
            <p>Demo preview ito gamit ang sample account.</p>

            <button
              onClick={() => navigate("/")}
              className="bg-orange-500 text-white px-4 py-2 rounded"
            >
              Mag-log in
            </button>
          </div>
        )}

        <div className="flex justify-between items-center mt-8">
          <div>
            <p className="text-green-700 font-bold uppercase">
              Iyong Account
            </p>

            <h1 className="text-5xl font-bold">Profile</h1>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="bg-green-700 text-white px-6 py-3 rounded-lg"
            >
              Pumunta sa Dashboard
            </button>

            {!isDemo && (
              <button
                onClick={handleLogout}
                className="border border-gray-300 bg-white px-4 py-3 rounded-lg"
              >
                Log out
              </button>
            )}
          </div>
        </div>

        {/* Profile Card */}
        <div className="grid md:grid-cols-3 gap-6 mt-6">
          <div className="md:col-span-2 bg-white rounded-xl shadow p-6">
            <div className="flex justify-between">
              <div className="flex gap-4">
                <div className="w-20 h-20 rounded-xl bg-green-100 text-green-700 flex items-center justify-center text-3xl font-bold">
                  {initials}
                </div>

                <div>
                  <h2 className="text-2xl font-bold">{user.name}</h2>

                  <span className="bg-green-100 text-green-700 px-3 py-1 rounded text-sm">
                    Student Plan ({user.currency})
                  </span>

                  <p className="mt-3 text-gray-500">{user.email}</p>
                </div>
              </div>

              {isDemo && (
                <button
                  onClick={() => navigate("/")}
                  className="border px-4 py-2 rounded-lg"
                >
                  Mag-log in para i-edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-4 mt-8">
              <div className="bg-gray-100 p-4 rounded-lg">
                <p>Gastos Ngayong Buwan</p>
                <h3 className="text-2xl font-bold">
                  ₱{Number(stats.totalExpenses).toLocaleString()}
                </h3>
              </div>

              <div className="bg-gray-100 p-4 rounded-lg">
                <p>Naititira</p>
                <h3 className="text-2xl font-bold">
                  ₱{Number(stats.totalBalance).toLocaleString()}
                </h3>
              </div>

              <div className="bg-gray-100 p-4 rounded-lg">
                <p>No-Spend Streak</p>
                <h3 className="text-2xl font-bold">1 Araw</h3>
              </div>

              <div className="bg-gray-100 p-4 rounded-lg">
                <p>Ipon Goals</p>
                <h3 className="text-2xl font-bold">3</h3>
              </div>
            </div>
          </div>

          {/* Checklist */}
          <div className="bg-white rounded-xl shadow p-6">
            <h2 className="font-bold text-xl mb-4">Setup Checklist</h2>

            <ul className="space-y-4">
              <li>✅ Nagawa ang account</li>
              <li>✅ Nakumpleto ang profile</li>
              <li>✅ May naitalang gastos</li>
            </ul>
          </div>
        </div>

        {/* Bottom Menus */}
        <div className="grid grid-cols-4 gap-4 mt-6">
          <div className="bg-white p-5 rounded-xl shadow">Categories</div>
          <div className="bg-white p-5 rounded-xl shadow">Allowance & Baon</div>
          <div className="bg-white p-5 rounded-xl shadow">Ipon Goals</div>
          <div className="bg-white p-5 rounded-xl shadow">Settings</div>
        </div>
      </div>
    </div>
  );
}