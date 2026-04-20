create database electric_company;
use electric_company;

create table main_user(
     user_id int primary key auto_increment not null,
     email varchar(50) unique,
     phone varchar(12),
     user_password varchar(255) not null,
     created_at timestamp default current_timestamp,
     user_role enum('customer','staff','engineer','admin') not null,
     constraint phone_con CHECK (phone regexp '[0-9]{10}$'),
     constraint email_c check (email regexp '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
     constraint password_c check (user_password regexp '^[A-Za-z0-9._%+-]{8,}$')
);

create table engineer(
       user_id int primary key,
       speciality varchar(20), 
       availability_status enum('offline','busy','available'),
       qualification varchar(50),
       foreign key(user_id) references main_user(user_id) 
);

create table customer(
       user_id int primary key,
       meter_no int unique, 
       address varchar(50) not null,
	   foreign key(user_id) references main_user(user_id) 
);

create table ticket(
    ticket_id int primary key not null,
    created_at timestamp default current_timestamp,
    updated_at timestamp ,
    ticket_description varchar(50), 
    engineer_id int not null,
    customer_id int not null,
    comment_id int not null,
    ticket_status enum('open','assigned','in_progress','resolved','close') not null,
    priority enum('critical','low','high','medium') not null,
    problem_type enum('power_cut','low_voltage','billing','meter_fault','others') not null,
    foreign key(customer_id) references customer(user_id),
    foreign key(engineer_id) references engineer(user_id),
    foreign key(comment_id) references main_user(user_id)
);

create table ticket_comment(
    cid int primary key not null,
    commented_at timestamp default current_timestamp,
    updated_at timestamp on UPDATE current_timestamp,
    ticket_id int not null,
    foreign key(ticket_id) references ticket(ticket_id)
);

alter table ticket drop foreign key ticket_ibfk_3;
alter table ticket drop column comment_id;

alter table ticket_comment 
add column user_id int not null,
add constraint fk_comment_user 
foreign key(user_id) references
main_user(user_id);


alter table ticket_comment modify cid int auto_increment;
alter table ticket modify ticket_id  int auto_increment;


alter table ticket_comment add constraint fk_ticket_id 
foreign key(ticket_id) references
ticket(ticket_id);

ALTER TABLE main_user ADD name VARCHAR(50);

