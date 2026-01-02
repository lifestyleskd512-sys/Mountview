import { rooms as initialRooms } from "@/lib/mock-data";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Search, Printer, Plus, Calendar, CheckCircle2, XCircle, 
  Wifi, LogOut 
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

export default function FrontDesk() {
  const { toast } = useToast();
  const [filter, setFilter] = useState("");
  const [bookings, setBookings] = useState<any[]>([]);
  const [wifiSettings, setWifiSettings] = useState(() => {
    const saved = localStorage.getItem("mv_wifi_settings");
    return saved ? JSON.parse(saved) : { ground: "mv@ground", floor1: "mv@floor1", floor2: "mv@floor2", top: "mv@top" };
  });
  const [rooms, setRooms] = useState(() => {
    const saved = localStorage.getItem("mv_rooms_state");
    return saved ? JSON.parse(saved) : initialRooms;
  });
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isWifiOpen, setIsWifiOpen] = useState(false);

  // New Booking State
  const [newGuest, setNewGuest] = useState({
    name: "", city: "", phone: "", cnic: "",
    checkIn: "", checkOut: "", roomType: "",
    assignedRoom: "", rackRate: "", advance: "0"
  });

  useEffect(() => {
    const loadData = () => {
      const storedBookings = JSON.parse(localStorage.getItem("mv_bookings") || "[]");
      setBookings(storedBookings);
      const storedRooms = JSON.parse(localStorage.getItem("mv_rooms_state") || JSON.stringify(initialRooms));
      setRooms(storedRooms);
    };
    loadData();
    window.addEventListener('storage', loadData);
    return () => window.removeEventListener('storage', loadData);
  }, []);

  const saveRoomsState = (updatedRooms: any) => {
    setRooms(updatedRooms);
    localStorage.setItem("mv_rooms_state", JSON.stringify(updatedRooms));
    window.dispatchEvent(new Event('storage'));
  };

  const calculateNights = (inDate: string, outDate: string) => {
    if (!inDate || !outDate) return 0;
    const nights = Math.ceil((new Date(outDate).getTime() - new Date(inDate).getTime()) / (1000 * 3600 * 24));
    return nights > 0 ? nights : 0;
  };

  const handleManualBooking = () => {
    const nights = calculateNights(newGuest.checkIn, newGuest.checkOut);
    if (!newGuest.assignedRoom || nights <= 0) {
      toast({ title: "Error", description: "Please assign a room and valid dates.", variant: "destructive" });
      return;
    }

    const updatedRooms = rooms.map((r: any) => 
      r.number === newGuest.assignedRoom ? { ...r, status: "Booked" } : r
    );
    saveRoomsState(updatedRooms);

    const booking = {
      ...newGuest,
      id: Date.now().toString(),
      nights,
      status: "CONFIRMED",
      createdAt: new Date().toISOString()
    };

    toast({ title: "Booking Confirmed", description: `Assigned Room ${newGuest.assignedRoom} to ${newGuest.name}` });
    setIsBookingOpen(false);
    printToken(booking);
  };

  const printToken = (booking: any) => {
    const room = rooms.find((r: any) => r.number === booking.assignedRoom);
    const floor = room?.floor || "1st Floor";
    const password = floor === "1st Floor" ? wifiSettings.floor1 : 
                    floor === "2nd Floor" ? wifiSettings.floor2 : 
                    floor === "Top Floor" ? wifiSettings.top : wifiSettings.ground;

    const win = window.open("", "_blank", "width=400,height=600");
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <style>
            body { font-family: monospace; padding: 20px; font-size: 14px; line-height: 1.4; }
            .header { text-align: center; font-weight: bold; font-size: 18px; margin-bottom: 20px; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; }
            .divider { border-bottom: 1px dashed #000; margin: 15px 0; }
            .token-body { margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="header">Mount View Hotel Skardu</div>
          <div class="divider"></div>
          <div><strong>Your Room #: ${booking.assignedRoom}</strong></div>
          <div>Floor: ${floor}</div>
          <div class="divider"></div>
          <div class="token-body">
            “Thank you for choosing Mount View Hotel Skardu.<br/>
            We wish you a comfortable and memorable stay with us.”
          </div>
          <div class="divider"></div>
          <div>WhatsApp: 0346-8484849</div>
          <div style="margin-top:10px;"><strong>Wi-Fi Password: ${password}</strong></div>
          <div class="divider"></div>
          <div class="footer">
            G Floor: ${wifiSettings.ground}<br/>
            1st Floor: ${wifiSettings.floor1}<br/>
            2nd Floor: ${wifiSettings.floor2}
          </div>
        </body>
      </html>
    `);
    win.document.close();
    win.print();
  };

  const updateBookingStatus = (id: string, newStatus: string, assignedRoom?: string) => {
    if (newStatus === "Approved" && assignedRoom) {
      const updatedRooms = rooms.map((r: any) => 
        r.number === assignedRoom ? { ...r, status: "Booked" } : r
      );
      saveRoomsState(updatedRooms);
    }
    const storedBookings = JSON.parse(localStorage.getItem("mv_bookings") || "[]");
    const updated = storedBookings.filter((b: any) => b.id !== id);
    localStorage.setItem("mv_bookings", JSON.stringify(updated));
    setBookings(updated);
    toast({
      title: newStatus === "Approved" ? "Booking Confirmed" : "Booking Declined",
      description: assignedRoom ? `Assigned to Room ${assignedRoom}` : "Reservation processed.",
    });
  };

  const filteredRooms = rooms.filter((r: any) => 
    r.number.toLowerCase().includes(filter.toLowerCase()) || 
    r.type.toLowerCase().includes(filter.toLowerCase())
  );

  const roomsByFloor = {
    "1st Floor": filteredRooms.filter((r: any) => r.floor === "1st Floor"),
    "2nd Floor": filteredRooms.filter((r: any) => r.floor === "2nd Floor"),
    "Top Floor": filteredRooms.filter((r: any) => r.floor === "Top Floor")
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Front Desk</h1>
          <p className="text-slate-500">Official Room Map & Management</p>
        </div>
        <div className="flex items-center gap-4">
           <Button variant="outline" className="gap-2" onClick={() => setIsWifiOpen(true)}>
             <Wifi className="h-4 w-4" /> Wi-Fi Settings
           </Button>
           <Dialog open={isBookingOpen} onOpenChange={setIsBookingOpen}>
             <DialogTrigger asChild>
               <Button className="gap-2 bg-primary">
                 <Plus className="h-4 w-4" /> New Booking
               </Button>
             </DialogTrigger>
             <DialogContent className="max-w-2xl">
               <DialogHeader><DialogTitle>Internal Reservation Form</DialogTitle></DialogHeader>
               <div className="grid grid-cols-2 gap-4 py-4">
                 <div className="space-y-2">
                   <Label>Guest Name</Label>
                   <Input value={newGuest.name} onChange={e => setNewGuest({...newGuest, name: e.target.value})} />
                 </div>
                 <div className="space-y-2">
                   <Label>Check-in</Label>
                   <Input type="date" value={newGuest.checkIn} onChange={e => setNewGuest({...newGuest, checkIn: e.target.value})} />
                 </div>
                 <div className="space-y-2">
                   <Label>Check-out</Label>
                   <Input type="date" value={newGuest.checkOut} onChange={e => setNewGuest({...newGuest, checkOut: e.target.value})} />
                 </div>
                 <div className="space-y-2">
                   <Label>Room Assignment</Label>
                   <Select onValueChange={v => setNewGuest({...newGuest, assignedRoom: v})}>
                     <SelectTrigger><SelectValue placeholder="Select Available Room" /></SelectTrigger>
                     <SelectContent>
                        {Object.entries(roomsByFloor).map(([floor, floorRooms]) => (
                          <div key={floor}>
                            <div className="px-2 py-1 text-xs font-bold text-slate-500 bg-slate-100">{floor}</div>
                            {floorRooms.map((r: any) => (
                              <SelectItem key={r.id} value={r.number} disabled={r.status !== "Available"}>
                                {r.number} - {r.type} {r.status !== "Available" ? `(${r.status})` : ""}
                              </SelectItem>
                            ))}
                          </div>
                        ))}
                     </SelectContent>
                   </Select>
                 </div>
                 <div className="space-y-2">
                   <Label>Rack Rate</Label>
                   <Input type="number" value={newGuest.rackRate} onChange={e => setNewGuest({...newGuest, rackRate: e.target.value})} />
                 </div>
               </div>
               <DialogFooter>
                 <Button className="w-full" onClick={handleManualBooking}>Confirm & Print Token</Button>
               </DialogFooter>
             </DialogContent>
           </Dialog>
        </div>
      </div>

      <Dialog open={isWifiOpen} onOpenChange={setIsWifiOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Floor-wise Wi-Fi Configuration</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Ground Floor Password</Label>
              <Input value={wifiSettings.ground} onChange={e => setWifiSettings({...wifiSettings, ground: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>1st Floor Password</Label>
              <Input value={wifiSettings.floor1} onChange={e => setWifiSettings({...wifiSettings, floor1: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>2nd Floor Password</Label>
              <Input value={wifiSettings.floor2} onChange={e => setWifiSettings({...wifiSettings, floor2: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Top Floor Password</Label>
              <Input value={wifiSettings.top} onChange={e => setWifiSettings({...wifiSettings, top: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={() => {
              localStorage.setItem("mv_wifi_settings", JSON.stringify(wifiSettings));
              setIsWifiOpen(false);
              toast({ title: "Updated", description: "Floor-wise passwords saved." });
            }}>Save Settings</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Tabs defaultValue="rooms" className="w-full">
        <TabsList className="bg-slate-100 p-1">
          <TabsTrigger value="rooms" className="px-8 font-bold">Room Map</TabsTrigger>
          <TabsTrigger value="bookings" className="relative px-8 font-bold">Pending Bookings</TabsTrigger>
        </TabsList>

        <TabsContent value="rooms" className="space-y-8 mt-6">
          {Object.entries(roomsByFloor).map(([floor, floorRooms]) => (
            <div key={floor} className="space-y-4">
              <h2 className="text-lg font-bold text-slate-700 border-b pb-2 flex items-center gap-2">
                <span className={cn(
                  "h-3 w-3 rounded-full",
                  floor === "1st Floor" ? "bg-blue-500" : floor === "2nd Floor" ? "bg-green-500" : "bg-red-500"
                )}></span>
                {floor}
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {floorRooms.map((room: any) => (
                  <Card key={room.id} className={cn(
                    "border-l-4 transition-all hover:shadow-md cursor-pointer",
                    room.status === "Available" ? "border-l-green-500" : 
                    room.status === "Occupied" ? "border-l-red-500" : "border-l-blue-500"
                  )}>
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-1">
                        <span className="font-bold text-lg text-slate-800">{room.number}</span>
                        <Badge variant="outline" className={cn(
                          "text-[9px] px-1 py-0 h-4",
                          room.status === "Available" ? "bg-green-50 text-green-700 border-green-200" :
                          room.status === "Occupied" ? "bg-red-50 text-red-700 border-red-200" :
                          "bg-blue-50 text-blue-700 border-blue-200"
                        )}>
                          {room.status === "Occupied" ? "In-House" : room.status}
                        </Badge>
                      </div>
                      <div className="text-[9px] text-slate-500 mb-2 font-bold uppercase">{room.type}</div>
                      {room.status === "Occupied" ? (
                        <Button variant="ghost" size="sm" className="w-full h-7 text-[9px] border border-dashed" onClick={() => {
                          const updated = rooms.map((r: any) => r.id === room.id ? {...r, status: "Available"} : r);
                          saveRoomsState(updated);
                        }}>Checkout</Button>
                      ) : room.status === "Booked" ? (
                        <Button size="sm" className="w-full h-7 text-[9px] bg-blue-600" onClick={() => {
                          const updated = rooms.map((r: any) => r.id === room.id ? {...r, status: "Occupied"} : r);
                          saveRoomsState(updated);
                        }}>Check-in</Button>
                      ) : (
                        <div className="text-[9px] text-green-600 font-bold">Ready</div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </TabsContent>

        <TabsContent value="bookings" className="mt-6">
           <div className="grid gap-4">
              {bookings.map((booking: any) => (
                <Card key={booking.id} className="p-5 border-l-4 border-l-blue-500 shadow-sm flex justify-between items-center">
                  <div>
                    <div className="font-bold text-lg">{booking.name}</div>
                    <div className="text-sm text-slate-500">{booking.roomType} | In: {booking.checkIn}</div>
                  </div>
                  <Dialog>
                    <DialogTrigger asChild><Button size="sm" className="bg-primary">Approve & Assign</Button></DialogTrigger>
                    <DialogContent>
                      <DialogHeader><DialogTitle>Assign Room</DialogTitle></DialogHeader>
                      <div className="py-4 space-y-4">
                        <Label>Select Room</Label>
                        <Select onValueChange={(roomNum) => {
                          updateBookingStatus(booking.id, "Approved", roomNum);
                          printToken({...booking, assignedRoom: roomNum});
                        }}>
                          <SelectTrigger><SelectValue placeholder="Select Available Room" /></SelectTrigger>
                          <SelectContent>
                             {rooms.filter((r: any) => r.status === "Available" && (r.type === booking.roomType || booking.roomType === "Any")).map((r: any) => (
                               <SelectItem key={r.id} value={r.number}>{r.number} ({r.floor})</SelectItem>
                             ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </DialogContent>
                  </Dialog>
                </Card>
              ))}
           </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
